#!/usr/bin/env node
/**
 * The `features` array compiles the way the docs write it — and still refuses
 * the wrong row.
 *
 * Every documented example omits type arguments (`features={[grouping("team"),
 * virtualize()]}`), and for most of v2 that did not compile: a factory with
 * nothing row-shaped to infer from resolved `TRow` to `unknown`, which was not
 * a `TableFeature<Row>`. The docs showed one thing and the compiler demanded
 * another — `grouping<Row>("team")` — so the shipped examples were wrong.
 *
 * Variance fixed it, and variance is exactly the kind of thing that regresses
 * silently: a phantom marker moved from a contravariant position back to a
 * covariant one breaks every documented example at once, and no runtime test
 * notices. So the compiler is the test. The fixtures have opposite
 * expectations:
 *
 * - `typing-fixtures/documented.ts` must compile clean. It is the docs.
 * - Both `preset-*.tsx` fixtures must compile a real adapter `DataTable`
 *   without a type argument or cast.
 * - `inline-callbacks.tsx` must compile for every kit: a callback written
 *   inside `features` sees the table's row, with no annotation.
 * - `export-alone.tsx` must compile for every kit: an export feature fits any
 *   table, alone in the array or kept in a constant.
 * - `typing-fixtures/wrong-row.ts` must NOT compile, and the diagnostic has to
 *   name the offending feature, so a caller mixing row types is told which
 *   entry is wrong rather than that the array is.
 *
 *   node scripts/check-feature-typing.mjs
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import ts from "typescript";

import { packageRel, REPO_ROOT } from "./packages.mjs";

const CORE = packageRel("core");
const REACT = packageRel("react");
const MUI = packageRel("adapter-mui");
const FIXTURES = join(REPO_ROOT, "scripts", "typing-fixtures");

/** The same compiler settings the packages build under. */
const OPTIONS = {
  jsx: ts.JsxEmit.ReactJSX,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  target: ts.ScriptTarget.ESNext,
  strict: true,
  noEmit: true,
  skipLibCheck: true,
  // The fixtures import the package by name, as a consumer does. Resolve
  // those names to SOURCE rather than `dist`, so the check runs before a
  // build and cannot pass on a stale one.
  baseUrl: REPO_ROOT,
  paths: {
    "@adapttable/core": [`${CORE}/src/index.ts`],
    "@adapttable/core/*": [`${CORE}/src/*.ts`],
    "@adapttable/react": [`${REACT}/src/index.ts`],
    "@adapttable/react/*": [`${REACT}/src/*.ts`],
    "@adapttable/mui": [`${MUI}/src/index.ts`],
    "@adapttable/mui/*": [`${MUI}/src/*.ts`],
  },
};

/** A diagnostic as plain text, with the line it is about. */
function describe({ file, start, messageText }) {
  const { line } = file.getLineAndCharacterOfPosition(start);
  return `line ${line + 1}: ${ts.flattenDiagnosticMessageText(messageText, " ")}`;
}

/** Type-check one fixture and return its diagnostics as plain text. */
function diagnose(file) {
  const program = ts.createProgram([join(FIXTURES, file)], OPTIONS);
  return ts
    .getPreEmitDiagnostics(program)
    .filter((d) => d.file?.fileName.endsWith(file))
    .map(describe);
}

/** Every entry of a kit, mapped to the source file its build starts from. */
function entryPaths(packageName, kit) {
  const { exports } = JSON.parse(
    readFileSync(join(REPO_ROOT, kit, "package.json"), "utf8")
  );
  return Object.fromEntries(
    Object.keys(exports).flatMap((entry) => {
      const source = entry === "." ? "index" : entry.slice(2);
      return ["ts", "tsx"]
        .map((extension) => `${kit}/src/${source}.${extension}`)
        .filter((file) => existsSync(join(REPO_ROOT, file)))
        .map((file) => [`@adapttable/${packageName}${entry.slice(1)}`, [file]]);
    })
  );
}

/**
 * Type-check generated consumer sources against one adapter's source entries,
 * in one program. Answers each file's diagnostics as plain text.
 */
function diagnoseGenerated(sources, packageName, packageDir) {
  const virtual = new Map(
    Object.entries(sources).map(([file, source]) => [
      join(FIXTURES, file),
      source,
    ])
  );
  const kit = packageRel(`adapter-${packageDir}`);
  const options = {
    ...OPTIONS,
    paths: {
      ...OPTIONS.paths,
      // A kit may hand on another kit's entries, as shadcn does Unstyled's.
      ...entryPaths("unstyled", packageRel("adapter-unstyled")),
      ...entryPaths(packageName, kit),
    },
  };
  const host = ts.createCompilerHost(options);
  const getSourceFile = host.getSourceFile.bind(host);
  const fileExists = host.fileExists.bind(host);
  const readFile = host.readFile.bind(host);
  host.fileExists = (name) => virtual.has(name) || fileExists(name);
  host.readFile = (name) => virtual.get(name) ?? readFile(name);
  host.getSourceFile = (name, languageVersion, onError, shouldCreate) =>
    virtual.has(name)
      ? ts.createSourceFile(name, virtual.get(name), languageVersion, true)
      : getSourceFile(name, languageVersion, onError, shouldCreate);
  const program = ts.createProgram([...virtual.keys()], options, host);
  const found = ts.getPreEmitDiagnostics(program);
  return [...virtual.keys()].map((name) =>
    found.filter((d) => d.file?.fileName === name).map(describe)
  );
}

/** The fixtures every kit compiles, written for `mui`. */
const INLINE = ["inline-callbacks.tsx", "export-alone.tsx"];

const problems = [];

const documented = diagnose("documented.ts");
if (documented.length > 0) {
  problems.push(
    "documented.ts must compile with no type arguments, and does not:\n    " +
      documented.join("\n    ")
  );
}

for (const fixture of ["preset-bare.tsx", "preset-configured.tsx"]) {
  const diagnostics = diagnose(fixture);
  if (diagnostics.length > 0) {
    problems.push(
      `${fixture} must compile with no type argument or cast, and does not:\n    ` +
        diagnostics.join("\n    ")
    );
  }
}

const presetContract = (packageName) => `
import type { StaticTableFeature, TableFeature } from "@adapttable/react";
import {
  standardFeatures,
  type StandardFeatureOptions,
} from "@adapttable/${packageName}/preset";

type PresetContract = <TRow>(
  options?: StandardFeatureOptions<TRow>
) => TableFeature<TRow>[];

export const preset: PresetContract = standardFeatures;
export const bare: StaticTableFeature[] = standardFeatures();
`;

for (const [packageName, packageDir] of [
  ["antd", "antd"],
  ["base-ui", "base-ui"],
  ["chakra", "chakra"],
  ["mantine", "mantine"],
  ["mui", "mui"],
  ["radix", "radix"],
  ["shadcn", "shadcn"],
  ["unstyled", "unstyled"],
]) {
  const written = (fixture) =>
    readFileSync(join(FIXTURES, fixture), "utf8").replaceAll(
      "@adapttable/mui",
      `@adapttable/${packageName}`
    );
  const [preset, ...inline] = diagnoseGenerated(
    {
      [`preset-${packageName}-parity.ts`]: presetContract(packageName),
      ...Object.fromEntries(
        INLINE.map((fixture) => [`${packageName}-${fixture}`, written(fixture)])
      ),
    },
    packageName,
    packageDir
  );
  if (preset.length > 0) {
    problems.push(
      `${packageName} preset does not match the shared generic contract:\n    ` +
        preset.join("\n    ")
    );
  }
  for (const [index, diagnostics] of inline.entries()) {
    if (diagnostics.length > 0) {
      problems.push(
        `${INLINE[index]} must compile for ${packageName} with no ` +
          `annotation, and does not:\n    ${diagnostics.join("\n    ")}`
      );
    }
  }
}

const wrong = diagnose("wrong-row.ts");
if (wrong.length === 0) {
  problems.push(
    "wrong-row.ts compiles, so a feature built for one row type is being " +
      "accepted by a table of another."
  );
} else if (!wrong.some((message) => message.includes("TableFeature<Person>"))) {
  problems.push(
    "wrong-row.ts fails, but the diagnostic does not name the feature's own " +
      "row type:\n    " +
      wrong.join("\n    ")
  );
}

if (problems.length > 0) {
  console.error(`feature typing: ${problems.length} problem(s)\n`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}

console.log(
  "feature typing: documented, preset and inline features compile bare, and " +
    "the wrong row still names the feature"
);
