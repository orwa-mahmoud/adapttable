/**
 * Where the tools the recorder and the publish command run are found.
 *
 * A tool is never taken by name from `PATH`, where any writable folder could
 * decide what `ffmpeg` means. It is looked for in a fixed list of folders,
 * and the first one that answers wins; a tool installed elsewhere is named
 * by its own environment variable, as an absolute path.
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";

/** The folders a package manager installs tools into. */
const SYSTEM_FOLDERS = ["/opt/homebrew/bin", "/usr/local/bin", "/usr/bin"];

/**
 * A tool the scripts run.
 *
 * @typedef {object} Tool
 * @property {string} name The file's name, `ffmpeg`.
 * @property {string} variable The environment variable that names the tool
 *   when it is installed somewhere else.
 * @property {readonly string[]} versionArgs Arguments the tool answers at
 *   once, to prove it runs.
 * @property {readonly string[]} [folders] Where to look; the folders a
 *   package manager installs into when left out.
 */

/** @type {Tool} */
export const FFMPEG = {
  name: "ffmpeg",
  variable: "FFMPEG",
  versionArgs: ["-version"],
};

/** @type {Tool} */
export const CLAUDE = {
  name: "claude",
  variable: "CLAUDE_BIN",
  versionArgs: ["--version"],
  // The CLI's own installer puts it in the account's folder.
  folders: [join(homedir(), ".local", "bin"), ...SYSTEM_FOLDERS],
};

/**
 * The paths a tool is looked for at.
 *
 * @param {Tool} tool
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {string[]} The path its variable names, or one for each folder.
 */
export function toolCandidates(tool, env = process.env) {
  const named = env[tool.variable]?.trim();
  if (named) {
    if (!isAbsolute(named)) {
      throw new Error(
        `${tool.variable} must be an absolute path, got "${named}"`
      );
    }
    return [named];
  }
  return (tool.folders ?? SYSTEM_FOLDERS).map((folder) =>
    join(folder, tool.name)
  );
}

/** Whether a tool at a path runs. */
function answers(path, args) {
  try {
    execFileSync(path, args, { stdio: "ignore" });
    return true;
  } catch {
    // Absent at this path, or present and refusing to run: not this one.
    return false;
  }
}

/** @type {Map<string, string>} */
const found = new Map();

/**
 * The absolute path of a tool that runs.
 *
 * @param {Tool} tool
 * @param {{ env?: NodeJS.ProcessEnv, runs?: (path: string, args: readonly string[]) => boolean }} [options]
 * @returns {string}
 * @throws when no candidate runs, naming where it looked and the variable
 *   that names another place.
 */
export function findTool(tool, { env = process.env, runs = answers } = {}) {
  const candidates = toolCandidates(tool, env);
  const key = candidates.join("\n");
  const known = found.get(key);
  if (known !== undefined) return known;
  const path = candidates.find((candidate) =>
    runs(candidate, tool.versionArgs)
  );
  if (path === undefined) {
    throw new Error(
      `${tool.name} was not found. Looked in: ${candidates.join(", ")}. Install it there, or name it with ${tool.variable}.`
    );
  }
  found.set(key, path);
  return path;
}

/**
 * The script of `npx` that ships with the Node that runs this script, so
 * neither `npx` nor `node` is taken from `PATH`.
 *
 * @param {string} [node] The path of the Node executable.
 * @returns {string}
 */
export function npxScript(node = process.execPath) {
  const folder = dirname(node);
  const candidates = [
    join(folder, "..", "lib", "node_modules", "npm", "bin", "npx-cli.js"),
    join(folder, "node_modules", "npm", "bin", "npx-cli.js"),
  ];
  const script = candidates.find((candidate) => existsSync(candidate));
  if (script === undefined) {
    throw new Error(
      `npx was not found beside ${node}. Looked in: ${candidates.join(", ")}.`
    );
  }
  return script;
}
