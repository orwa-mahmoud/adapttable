/**
 * Type-checks in-memory files as a consumer's would be: each sits in a
 * workspace package's folder, so its imports resolve through that package's
 * own dependencies and the built entries their manifests export.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import ts from "typescript";

const REPO = fileURLToPath(new URL("../../../../", import.meta.url));

/** Each workspace package's folder, by package name. */
export function workspaceFolders(): Map<string, string> {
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

const OPTIONS: ts.CompilerOptions = {
  jsx: ts.JsxEmit.ReactJSX,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  target: ts.ScriptTarget.ESNext,
  lib: ["lib.esnext.d.ts", "lib.dom.d.ts"],
  strict: true,
  noEmit: true,
  skipLibCheck: true,
  types: [],
};

/**
 * Type-check files that exist only in memory.
 *
 * @param files - Each file's source, by its absolute path.
 * @returns One line per diagnostic in those files, with its repository path.
 */
export function diagnose(files: ReadonlyMap<string, string>): string[] {
  const host = ts.createCompilerHost(OPTIONS);
  const fileExists = host.fileExists.bind(host);
  const readFile = host.readFile.bind(host);
  const getSourceFile = host.getSourceFile.bind(host);
  host.fileExists = (name) => files.has(name) || fileExists(name);
  host.readFile = (name) => files.get(name) ?? readFile(name);
  host.getSourceFile = (name, version, ...rest) => {
    const source = files.get(name);
    return source === undefined
      ? getSourceFile(name, version, ...rest)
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
