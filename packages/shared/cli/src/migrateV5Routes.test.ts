/**
 * Every name the v5 codemod routes resolves after the rewrite: a file that
 * imports the v4 name, migrated, type-checks against the built v5 packages
 * from inside the package a consumer would import it in.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import ts from "typescript";
import { describe, expect, it } from "vitest";

import { migrateV5Source } from "./migrateV5";
import { CORE_V5_MOVES, V5_RENAMES } from "./migrateV5Moves";

const REPO = fileURLToPath(new URL("../../../../", import.meta.url));

/** Each workspace package's folder, by package name. */
function workspaceFolders(): Map<string, string> {
  const folders = new Map<string, string>();
  const packages = join(REPO, "packages");
  for (const group of readdirSync(packages)) {
    for (const folder of readdirSync(join(packages, group))) {
      const manifest = join(packages, group, folder, "package.json");
      if (!existsSync(manifest)) continue;
      const { name } = JSON.parse(readFileSync(manifest, "utf8")) as {
        name: string;
      };
      folders.set(name, join(packages, group, folder));
    }
  }
  return folders;
}

/** `@adapttable/vue/features` as its package, `@adapttable/vue`. */
function packageOf(entry: string): string {
  return entry.split("/").slice(0, 2).join("/");
}

/** The v4 names the codemod routes, by the entry a v4 file imported them from. */
function routedNames(): Map<string, string[]> {
  const names = new Map<string, string[]>(
    Object.entries(V5_RENAMES).map(([entry, renames]) => [
      entry,
      Object.keys(renames),
    ])
  );
  const core = names.get("@adapttable/core") ?? [];
  names.set("@adapttable/core", [
    ...new Set([...core, ...Object.values(CORE_V5_MOVES).flat()]),
  ]);
  return names;
}

/** A v4 file that imports every routed name of one entry and uses each. */
function v4Source(entry: string, names: readonly string[]): string {
  return `import { ${names.join(", ")} } from "${entry}";\nexport { ${names.join(", ")} };\n`;
}

const OPTIONS: ts.CompilerOptions = {
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  target: ts.ScriptTarget.ESNext,
  strict: true,
  noEmit: true,
  skipLibCheck: true,
  types: [],
};

/** Type-check in-memory files, each at the path a consumer's file would have. */
function diagnose(files: ReadonlyMap<string, string>): string[] {
  const host = ts.createCompilerHost(OPTIONS);
  const { fileExists, readFile, getSourceFile } = host;
  host.fileExists = (name) => files.has(name) || fileExists.call(host, name);
  host.readFile = (name) => files.get(name) ?? readFile.call(host, name);
  host.getSourceFile = (name, version, ...rest) => {
    const source = files.get(name);
    return source === undefined
      ? getSourceFile.call(host, name, version, ...rest)
      : ts.createSourceFile(name, source, version, true);
  };
  return ts
    .getPreEmitDiagnostics(ts.createProgram([...files.keys()], OPTIONS, host))
    .filter((diagnostic) => files.has(diagnostic.file?.fileName ?? ""))
    .map(
      (diagnostic) =>
        `${diagnostic.file?.fileName.slice(REPO.length)}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, " ")}`
    );
}

describe("the v5 routes", () => {
  it("leave every routed import resolving in the built v5 packages", () => {
    const folders = workspaceFolders();
    const files = new Map<string, string>();
    const issues: string[] = [];
    let index = 0;
    for (const [entry, names] of routedNames()) {
      const folder = folders.get(packageOf(entry));
      expect(folder, entry).toBeDefined();
      const migrated = migrateV5Source(v4Source(entry, names));
      issues.push(...migrated.issues.map((issue) => issue.message));
      files.set(
        join(folder ?? REPO, `migrate-v5-route-${index}.ts`),
        migrated.code
      );
      index += 1;
    }
    expect(issues).toEqual([]);
    expect(diagnose(files)).toEqual([]);
  }, 120_000);
});
