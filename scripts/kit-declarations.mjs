/**
 * Name a kit's borrowed types by the package the kit depends on.
 *
 * A kit lists its framework binding and never core. TypeScript names an
 * inferred type by the module that declares it, so a kit's declarations can
 * say `import("@adapttable/core").BulkAction`: a package manager that links
 * only what a package lists cannot find it, and the type is lost to the app.
 * This rewrites each such name to the binding's own entry, and fails the
 * build on a name the binding does not export.
 *
 *   node scripts/kit-declarations.mjs    in a kit's folder, after its build
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const CORE = "@adapttable/core";
const BINDINGS = [
  "@adapttable/react",
  "@adapttable/vue",
  "@adapttable/angular",
];

/** The binding entries a type may be named by: the main one where it can. */
const ENTRIES = [".", "./adapter"];

const CORE_TYPE =
  /import\("@adapttable\/core(?:\/[\w-]+)?"\)\.([A-Za-z_$][\w$]*)/g;
const CORE_MODULE = /"@adapttable\/core(?:\/[\w-]+)?"/;
const DECLARATION = /\.d\.(?:ts|cts|mts)$/;

/** The first declaration file an export condition leads to. */
function typesOf(condition) {
  if (typeof condition === "string") {
    return DECLARATION.test(condition) ? condition : undefined;
  }
  if (!condition || typeof condition !== "object") return undefined;
  for (const value of [condition.types, ...Object.values(condition)]) {
    const found = typesOf(value);
    if (found) return found;
  }
  return undefined;
}

/**
 * The names a bundled declaration file exports.
 *
 * @param {string} declarations - The file's text.
 * @returns {Set<string>}
 */
export function exportedNames(declarations) {
  const names = new Set();
  for (const [, list] of declarations.matchAll(
    /^export (?:type )?\{([^}]*)\}/gm
  )) {
    for (const item of list.split(",")) {
      const name = item
        .trim()
        .replace(/^type /, "")
        .split(" as ")
        .at(-1);
      if (name) names.add(name);
    }
  }
  const declared =
    /^export (?:declare )?(?:abstract )?(?:interface|type|class|const|function|enum) ([A-Za-z_$][\w$]*)/gm;
  for (const [, name] of declarations.matchAll(declared)) names.add(name);
  return names;
}

/**
 * A declaration file whose core types are named by the binding.
 *
 * @param {string} declarations - The kit's declaration file.
 * @param {{ specifier: string, names: Set<string> }[]} entries - The binding's
 *   entries, in the order to prefer them.
 * @param {string} file - Its name, for an error.
 */
export function namedByBinding(declarations, entries, file) {
  const named = declarations.replace(CORE_TYPE, (_, name) => {
    const entry = entries.find(({ names }) => names.has(name));
    if (!entry) {
      throw new Error(
        `${file}: the type ${name} comes from ${CORE}, which the kit does not list, and ${entries.map(({ specifier }) => specifier).join(" and ")} do not export it. Export it from the binding.`
      );
    }
    return `import(${JSON.stringify(entry.specifier)}).${name}`;
  });
  const left = CORE_MODULE.exec(named);
  if (left) {
    throw new Error(
      `${file}: the declarations import ${left[0]}, which the kit does not list`
    );
  }
  return named;
}

/**
 * Rewrite the declarations of a kit's `dist`. A package that lists core, or
 * no binding, is left as it is.
 *
 * @param {string} packageDir
 * @returns {number} How many files changed.
 */
export function nameKitDeclarations(packageDir) {
  const { dependencies = {} } = JSON.parse(
    readFileSync(join(packageDir, "package.json"), "utf8")
  );
  const binding = BINDINGS.find((name) => name in dependencies);
  if (!binding || CORE in dependencies) return 0;
  const bindingDir = join(packageDir, "node_modules", binding);
  const manifest = JSON.parse(
    readFileSync(join(bindingDir, "package.json"), "utf8")
  );
  const entries = ENTRIES.flatMap((entry) => {
    const types = typesOf(manifest.exports?.[entry]);
    return types
      ? [
          {
            specifier: entry === "." ? binding : binding + entry.slice(1),
            names: exportedNames(readFileSync(join(bindingDir, types), "utf8")),
          },
        ]
      : [];
  });
  const outDir = join(packageDir, "dist");
  let changed = 0;
  if (!existsSync(outDir)) return changed;
  for (const file of readdirSync(outDir, { recursive: true })) {
    if (!DECLARATION.test(file)) continue;
    const path = join(outDir, file);
    const before = readFileSync(path, "utf8");
    const after = namedByBinding(before, entries, file);
    if (after === before) continue;
    writeFileSync(path, after);
    changed += 1;
  }
  return changed;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const changed = nameKitDeclarations(process.cwd());
  console.log(
    `kit declarations: ${String(changed)} file(s) name their binding in place of core`
  );
}
