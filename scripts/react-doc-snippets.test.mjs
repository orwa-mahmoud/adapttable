/** Compile the React guides' complete examples exactly as they are printed. */
import assert from "node:assert/strict";
import {
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { it } from "node:test";

import ts from "typescript";

import { entrySource } from "./feature-entry-source.mjs";
import { REPO_ROOT } from "./packages.mjs";

const DOCS = join(REPO_ROOT, "docs");
const SHOWCASE = join(REPO_ROOT, "apps", "showcase");

/** The guides whose complete examples are compiled. */
const PAGES = [
  "cell-editing.md",
  "nested-tables.md",
  "realtime.md",
  "row-grouping.md",
];

/**
 * An example is complete when it imports what it uses and exports a component:
 * a reader can paste it into a file. Shorter blocks are excerpts of the page
 * around them.
 */
function completeExamples() {
  return PAGES.flatMap((page) => {
    const markdown = readFileSync(join(DOCS, page), "utf8");
    const found = [...markdown.matchAll(/^```tsx\r?\n([\s\S]*?)^```\s*$/gm)]
      .map((match) => ({
        page,
        code: match[1],
        line: markdown.slice(0, match.index).split("\n").length + 1,
      }))
      .filter(
        ({ code }) =>
          /^import /m.test(code) && /^export (?:default )?function /m.test(code)
      );
    assert.ok(found.length > 0, `docs/${page} has no complete example`);
    return found;
  });
}

/** Every entry the examples import, resolved to its authored source. */
function sourcePaths(examples) {
  const specifiers = new Set(
    examples.flatMap(({ code }) =>
      [...code.matchAll(/from "(@adapttable\/[\w/-]+)"/g)].map(
        (match) => match[1]
      )
    )
  );
  return Object.fromEntries(
    [...specifiers].map((specifier) => {
      const source = entrySource(specifier);
      assert.ok(source, `${specifier} is not a published entry`);
      return [specifier, [source]];
    })
  );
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
        paths: sourcePaths(examples),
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
  assert.deepEqual(compile(completeExamples()), []);
});
