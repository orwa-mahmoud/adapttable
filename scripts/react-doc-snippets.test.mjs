/** Compile the React guides' complete examples exactly as they are printed. */
import assert from "node:assert/strict";
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { it } from "node:test";

import ts from "typescript";

import { sourcePaths } from "./feature-entry-source.mjs";
import { REPO_ROOT } from "./packages.mjs";

const DOCS = join(REPO_ROOT, "docs");
const SHOWCASE = join(REPO_ROOT, "apps", "showcase");

/**
 * Guides, or one example of a guide named by its component, whose inline row
 * callbacks wait for the row type the feature factories infer; they join the
 * check with that inference.
 */
const HELD = new Set([
  "cell-editing.md",
  "nested-tables.md",
  "row-grouping.md",
  "toolbar-and-view-controls.md#Budgets",
]);

/**
 * Modules a guide imports that the workspace does not install: another
 * router, or the reader's own kit. An example that imports one is not compiled.
 */
const NOT_INSTALLED = new Set([
  "@acme/ui",
  "@tanstack/react-router",
  "next/navigation",
  "react-router",
]);

/** The React guides: every page at the top of `docs/`. */
const PAGES = readdirSync(DOCS)
  .filter((file) => file.endsWith(".md") && !HELD.has(file))
  .sort();

/** Whether every module the example imports resolves from one pasted file. */
function standsAlone(code) {
  return [...code.matchAll(/ from "([^"]+)"/g)].every(
    ([, module]) => !module.startsWith(".") && !NOT_INSTALLED.has(module)
  );
}

/** The component an example exports. */
function componentName(code) {
  return /^export (?:default )?function (\w+)/m.exec(code)?.[1];
}

/**
 * An example is complete when it imports what it uses and exports a component:
 * a reader can paste it into a file. Shorter blocks are excerpts of the page
 * around them, and a block that imports a sibling file is one file of several.
 */
function completeExamples() {
  return PAGES.flatMap((page) => {
    const markdown = readFileSync(join(DOCS, page), "utf8");
    return [...markdown.matchAll(/^```tsx\r?\n([\s\S]*?)^```\s*$/gm)]
      .map((match) => ({
        page,
        code: match[1],
        line: markdown.slice(0, match.index).split("\n").length + 1,
      }))
      .filter(
        ({ code }) =>
          /^import /m.test(code) &&
          componentName(code) !== undefined &&
          standsAlone(code) &&
          !HELD.has(`${page}#${componentName(code)}`)
      );
  });
}

/**
 * Every entry of the shared and React packages, resolved to its authored
 * source, so an example is checked against the code and not against a build.
 */
function workspacePaths() {
  return sourcePaths((pkg) => pkg.group === "shared" || pkg.group === "react");
}

function compile(examples) {
  const scratch = mkdtempSync(join(tmpdir(), "adapttable-react-docs-"));
  try {
    symlinkSync(
      join(SHOWCASE, "node_modules"),
      join(scratch, "node_modules"),
      "junction"
    );
    const named = new Map(
      examples.map((example, index) => [
        `${basename(example.page, ".md")}-${index}.tsx`,
        example,
      ])
    );
    for (const [file, { code }] of named)
      writeFileSync(join(scratch, file), code);
    const program = ts.createProgram(
      [...named.keys()].map((file) => join(scratch, file)),
      {
        jsx: ts.JsxEmit.ReactJSX,
        module: ts.ModuleKind.ESNext,
        moduleResolution: ts.ModuleResolutionKind.Bundler,
        target: ts.ScriptTarget.ESNext,
        lib: ["lib.esnext.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
        strict: true,
        noEmit: true,
        skipLibCheck: true,
        types: [],
        paths: workspacePaths(),
      }
    );
    return ts.getPreEmitDiagnostics(program).flatMap((diagnostic) => {
      const example = named.get(basename(diagnostic.file?.fileName ?? ""));
      if (!example) return [];
      const { line } = diagnostic.file.getLineAndCharacterOfPosition(
        diagnostic.start
      );
      const message = ts.flattenDiagnosticMessageText(
        diagnostic.messageText,
        " "
      );
      return [`docs/${example.page}:${example.line + line}: ${message}`];
    });
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

it("compiles every complete React guide example", () => {
  const examples = completeExamples();
  assert.ok(examples.length > 0, "no React guide has a complete example");
  assert.deepEqual(compile(examples), []);
});
