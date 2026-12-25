import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, extname, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import type { KitInfo } from "./detect";
import type { MigrationResult } from "./importMigration";
import type { InitIO, InitOptions } from "./init";
import { InitError } from "./initError";
import type { FileResult } from "./steps";

/**
 * What a migrate command does to one file: its source and its path in, and
 * whether the result is only looked at. A result may hold the templates the
 * file names, each by its path from it.
 */
type FileMigration = (
  source: string,
  file: string,
  check: boolean
) => MigrationResult & Partial<Pick<FileResult, "beside">>;

/** The result of a migration that leaves a file as it is. */
function untouched(source: string): MigrationResult {
  return { code: source, changed: false, movedImports: 0, issues: [] };
}

/**
 * A migration of script source, applied to a file by its kind: the script
 * blocks of a Vue component, nothing in an Angular template, the whole of a
 * script file.
 */
async function scriptMigration(
  load: () => Promise<(source: string) => MigrationResult>
): Promise<FileMigration> {
  const [migrate, { migrateVueScripts }] = await Promise.all([
    load(),
    import("./importMigration"),
  ]);
  return (source, file) => {
    if (file.endsWith(".vue")) return migrateVueScripts(source, migrate);
    if (file.endsWith(".html")) return untouched(source);
    return migrate(source);
  };
}

/**
 * Each migrate command and the loader of its transform. A command's code is
 * read from disk when that command runs, so `--help`, `init` and each
 * migration start without parsing the others.
 */
const MIGRATIONS: Readonly<Record<string, () => Promise<FileMigration>>> = {
  "migrate-v3": () =>
    scriptMigration(async () => (await import("./migrateV3")).migrateV3Source),
  "migrate-v4": async () => (await import("./migrateV4")).migrateV4File,
  "migrate-v5": () =>
    scriptMigration(async () => (await import("./migrateV5")).migrateV5Source),
  "migrate-v6": async () => {
    const { migrateV6File } = await import("./migrateV6");
    return (source, file, check) => {
      if (file.endsWith(".html")) return untouched(source);
      const readBeside = (path: string): string | undefined => {
        const beside = resolve(dirname(file), path);
        return existsSync(beside) ? readFileSync(beside, "utf8") : undefined;
      };
      return migrateV6File(source, readBeside, check ? "read" : "written");
    };
  },
};

const SOURCE_EXTENSIONS = new Set([
  ".cjs",
  ".cts",
  ".html",
  ".js",
  ".jsx",
  ".mjs",
  ".mts",
  ".ts",
  ".tsx",
  ".vue",
]);
const SKIPPED_DIRECTORIES = new Set([
  ".git",
  ".next",
  ".turbo",
  "build",
  "coverage",
  "dist",
  "node_modules",
]);

function createNodeIO(cwd: string): InitIO {
  return {
    readFile(relativePath) {
      const full = resolve(cwd, relativePath);
      return existsSync(full) ? readFileSync(full, "utf8") : undefined;
    },
    writeFile(relativePath, contents) {
      const full = resolve(cwd, relativePath);
      mkdirSync(dirname(full), { recursive: true });
      writeFileSync(full, contents, "utf8");
    },
    exists(relativePath) {
      return existsSync(resolve(cwd, relativePath));
    },
    listRootFiles() {
      try {
        return readdirSync(cwd);
      } catch {
        return [];
      }
    },
    log(message) {
      console.log(message);
    },
  };
}

function sourceFiles(path: string): string[] {
  if (!existsSync(path)) {
    throw new InitError(`Migration path does not exist: ${path}`);
  }
  const real = realpathSync(path);
  const stat = statSync(real);
  if (stat.isFile()) {
    return SOURCE_EXTENSIONS.has(extname(real)) ? [real] : [];
  }
  if (!stat.isDirectory()) return [];

  const files: string[] = [];
  for (const entry of readdirSync(real, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) continue;
    const child = resolve(real, entry.name);
    if (entry.isDirectory()) {
      if (!SKIPPED_DIRECTORIES.has(entry.name))
        files.push(...sourceFiles(child));
    } else if (SOURCE_EXTENSIONS.has(extname(entry.name))) {
      files.push(child);
    }
  }
  return files;
}

function migrateFile(
  cwd: string,
  file: string,
  check: boolean,
  migrate: FileMigration
): { changedFiles: number; movedImports: number; issueCount: number } {
  const source = readFileSync(file, "utf8");
  const result = migrate(source, file, check);
  const { beside = [] } = result;
  const displayPath = relative(cwd, file) || file;
  const ownChange = result.code !== source;
  if (!check) {
    if (ownChange) writeFileSync(file, result.code, "utf8");
    for (const { path, code } of beside)
      writeFileSync(resolve(dirname(file), path), code, "utf8");
  }
  for (const issue of result.issues) {
    console.error(
      `${displayPath}:${issue.line}:${issue.column} ${issue.message}`
    );
  }
  return {
    changedFiles: (ownChange ? 1 : 0) + beside.length,
    movedImports: result.movedImports,
    issueCount: result.issues.length,
  };
}

function runMigrate(
  command: string,
  migrate: FileMigration,
  cwd: string,
  argv: readonly string[]
): number {
  const check = argv.includes("--check");
  const unknownOption = argv.find(
    (argument) => argument.startsWith("-") && argument !== "--check"
  );
  if (unknownOption) {
    throw new InitError(`Unknown ${command} option: ${unknownOption}`);
  }

  const inputs = argv.filter((argument) => !argument.startsWith("-"));
  const files = [
    ...new Set(
      (inputs.length ? inputs : ["."]).flatMap((input) =>
        sourceFiles(resolve(cwd, input))
      )
    ),
  ].sort((left, right) => left.localeCompare(right, "en"));
  const root = realpathSync(cwd);
  let changedFiles = 0;
  let movedImports = 0;
  let issueCount = 0;

  for (const file of files) {
    const result = migrateFile(root, file, check, migrate);
    changedFiles += result.changedFiles;
    movedImports += result.movedImports;
    issueCount += result.issueCount;
  }

  const verb = check ? "Would update" : "Updated";
  console.log(
    `${verb} ${changedFiles} file(s); moved ${movedImports} import(s).`
  );
  if (issueCount > 0) {
    console.error(
      `${issueCount} ambiguous migration(s) require manual changes; no guesses were written.`
    );
  }
  if (changedFiles > 0 && check) return 1;
  return issueCount > 0 ? 1 : 0;
}

/** The options written after `init`; `--kit=<kit>` reads as `--kit <kit>`. */
function initOptions(
  argv: readonly string[],
  kits: readonly KitInfo[]
): InitOptions {
  const args = argv.flatMap((argument) =>
    argument.startsWith("--kit=") ? argument.split("=", 2) : [argument]
  );
  let kit;
  for (let index = 0; index < args.length; index++) {
    const argument = args[index];
    if (argument === "--force") continue;
    if (argument !== "--kit")
      throw new InitError(`Unknown init option: ${argument}`);
    const name = args[++index];
    kit = kits.find((entry) => entry.kit === name)?.kit;
    if (kit === undefined)
      throw new InitError(`Unknown kit: ${name ?? "(missing --kit value)"}`);
  }
  return { force: args.includes("--force"), kit };
}

/** Scaffold a table into the project at `cwd`. */
async function runInitCommand(
  argv: readonly string[],
  cwd: string
): Promise<void> {
  const [{ runInit }, { KITS }, { findPackageManager }] = await Promise.all([
    import("./init"),
    import("./detect"),
    import("./findPackageManager"),
  ]);
  runInit(createNodeIO(cwd), {
    ...initOptions(argv.slice(1), KITS),
    packageManager: findPackageManager(cwd),
  });
}

async function main(argv: readonly string[], cwd: string): Promise<number> {
  const command = argv[0];
  // A bare `adapttable` must never write files — require the explicit
  // command and show usage instead.
  if (
    command === undefined ||
    command === "help" ||
    argv.includes("--help") ||
    argv.includes("-h")
  ) {
    console.log(
      "Usage:\n  adapttable init [--force] [--kit <kit>]\n  adapttable migrate-v3 [paths...] [--check]\n  adapttable migrate-v4 [paths...] [--check]\n  adapttable migrate-v5 [paths...] [--check]\n  adapttable migrate-v6 [paths...] [--check]\n  adapttable --version\n\nScaffold a table, or migrate the provably safe parts of v2, v3, v4 or v5 source. migrate-v6 also upgrades Vue tables to 0.13 and Angular tables to 0.17."
    );
    return 0;
  }
  if (command === "--version") {
    const manifest = readFileSync(
      new URL("../package.json", import.meta.url),
      "utf8"
    );
    console.log((JSON.parse(manifest) as { version: string }).version);
    return 0;
  }
  const loadMigration = Object.hasOwn(MIGRATIONS, command)
    ? MIGRATIONS[command]
    : undefined;
  if (command !== "init" && loadMigration === undefined) {
    console.error(
      `Unknown command "${command}". Try: adapttable init, adapttable migrate-v3, adapttable migrate-v4, adapttable migrate-v5 or adapttable migrate-v6`
    );
    return 1;
  }

  try {
    // The command's code loads before any file is read or written, so a
    // failed load reports and changes nothing.
    if (loadMigration) {
      return runMigrate(command, await loadMigration(), cwd, argv.slice(1));
    }
    await runInitCommand(argv, cwd);
    return 0;
  } catch (error) {
    const message = error instanceof InitError ? error.message : String(error);

    console.error(`adapttable: ${message}`);
    return 1;
  }
}

/** Run the CLI. Tests call this; the bin exits with its status. */
export function runCli(
  argv: readonly string[],
  cwd: string = process.cwd()
): Promise<number> {
  return main(argv, cwd);
}

/**
 * Exit when this module is the program the user ran.
 *
 * @param moduleUrl - This module's `import.meta.url`.
 * @param entry - The program path, `process.argv[1]` for the bin. A package
 *   bin is a symlink, and Node resolves `import.meta.url` through it, so the
 *   path is compared after resolving its links.
 * @param argv - Arguments after the program path.
 */
export async function runCliEntry(
  moduleUrl: string,
  entry: string | undefined = process.argv[1],
  argv: readonly string[] = process.argv.slice(2)
): Promise<void> {
  if (
    entry &&
    existsSync(entry) &&
    moduleUrl === pathToFileURL(realpathSync(entry)).href
  ) {
    process.exit(await runCli(argv));
  }
}

await runCliEntry(import.meta.url);
