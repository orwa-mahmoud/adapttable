/**
 * Compile a package's development warnings out of its production build.
 *
 * A warning gated at runtime still ships its message: the bundle carries every
 * string whether or not it can ever print. The production build therefore
 * drops each warning statement — the call and its message — from the source
 * before bundling, and the development build keeps them. Only a statement can
 * go: a warning used as a value has no empty replacement, so the build fails
 * on one rather than leave its text behind.
 *
 * A function that exists only to warn goes the same way: a hook or a watcher
 * around a warning would otherwise stay as an empty shell that still
 * subscribes and runs. Its call statements are dropped, and the bundler then
 * drops the unused function.
 */
import { Rolldown } from "tsdown";

/**
 * Every node of an ESTree program, with its parent. A visit that returns
 * `false` keeps the walk out of that node.
 *
 * @param {object} node
 * @param {(node: object, parent: object | undefined) => boolean | void} visit
 * @param {object | undefined} parent
 */
function walk(node, visit, parent = undefined) {
  if (visit(node, parent) === false) return;
  for (const value of Object.values(node)) {
    const children = Array.isArray(value) ? value : [value];
    for (const child of children) {
      if (
        child &&
        typeof child === "object" &&
        typeof child.type === "string"
      ) {
        walk(child, visit, node);
      }
    }
  }
}

/**
 * Whether a function is one the production build drops, by its name.
 *
 * @typedef {(name: string) => boolean} WarningName
 */

/**
 * The test for one name, or the one given.
 *
 * @param {string | WarningName} callee
 * @returns {WarningName}
 */
const namedBy = (callee) =>
  typeof callee === "string" ? (name) => name === callee : callee;

/** Each identifier a module calls, read without parsing it. */
const CALLED = /\b([A-Za-z_$][\w$]*)\s*\(/g;

/**
 * Whether a module's text can hold a call the build drops, so that only such
 * modules are parsed.
 *
 * @param {string} code
 * @param {WarningName} isWarning
 */
function mayCall(code, isWarning) {
  for (const match of code.matchAll(CALLED)) {
    if (isWarning(match[1])) return true;
  }
  return false;
}

/**
 * The warning calls in a program: the statements a production build drops,
 * and any call it cannot drop because it is used as a value.
 *
 * @param {object} program
 * @param {string | WarningName} callee - The warning function's name, or a
 *   test for the names of the functions that only warn.
 */
export function warningCalls(program, callee) {
  const isWarning = namedBy(callee);
  const statements = [];
  const values = [];
  walk(program, (node, parent) => {
    if (
      node.type !== "CallExpression" ||
      node.callee.type !== "Identifier" ||
      !isWarning(node.callee.name)
    ) {
      return;
    }
    if (parent?.type !== "ExpressionStatement") {
      values.push(node);
      return;
    }
    // The whole statement goes, so a warning inside it goes with it.
    statements.push(parent);
    return false;
  });
  return { statements, values };
}

/**
 * The plugin.
 *
 * @param {{ callee: string | WarningName, include: (id: string) => boolean }} options -
 *   The warning function's name, or a test for the names of the functions
 *   that only warn, and which modules' calls are dropped.
 */
export function stripDevWarnings({ callee, include }) {
  const isWarning = namedBy(callee);
  const label = typeof callee === "string" ? `${callee}()` : "warning";
  let sourcesSeen = 0;
  let dropped = 0;
  return {
    name: "adapttable:strip-dev-warnings",
    transform(code, id) {
      if (!include(id)) return null;
      sourcesSeen += 1;
      if (!mayCall(code, isWarning)) return null;
      const lang = id.endsWith(".tsx") ? "tsx" : "ts";
      const { statements, values } = warningCalls(
        this.parse(code, { lang }),
        isWarning
      );
      if (values.length > 0) {
        const at = values
          .map((node) => `${node.callee.name}() at ${String(node.start)}`)
          .join(", ");
        throw new Error(
          `${id}: ${at} is used as a value; the production build can only drop a statement`
        );
      }
      if (statements.length === 0) return null;
      const edited = new Rolldown.RolldownMagicString(code);
      // An empty block keeps an unbraced `if (…) warn(…)` well formed.
      for (const statement of statements) {
        edited.overwrite(statement.start, statement.end, "{}");
      }
      dropped += statements.length;
      // The map's fields are getters on a native object: serialize it, named
      // after the module, so the bundler can chain every position.
      const map = JSON.parse(
        edited.generateMap({ source: id, hires: true }).toString()
      );
      return { code: edited.toString(), map };
    },
    buildEnd(error) {
      // A build that already failed reports its own error.
      if (error) return;
      if (sourcesSeen > 0 && dropped === 0) {
        throw new Error(
          `strip-dev-warnings: no ${label} statement was dropped; the production build would ship every warning`
        );
      }
    },
  };
}
