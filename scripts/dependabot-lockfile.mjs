/**
 * Rewrite a Dependabot commit's pnpm-lock.yaml so only its update moves.
 *
 * Dependabot's resolver moves packages the update never named. This starts
 * from the lockfile the branch was cut from, lets the pinned pnpm resolve the
 * updated manifests, then updates the packages the commit message names that
 * are still behind: transitive ones, and ones an override in
 * pnpm-workspace.yaml holds. An update that still has not landed fails the
 * run, so a pull request never reports a fix its lockfile does not carry.
 *
 * Runs on a checkout of the Dependabot commit with its parent, and needs no
 * installed dependencies.
 *
 *   node scripts/dependabot-lockfile.mjs
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { resolvePnpm } from "./build-vue-browser-consumer.mjs";
import { gitBinary } from "./git-binary.mjs";
import { REPO_ROOT } from "./packages.mjs";

const LOCKFILE = "pnpm-lock.yaml";
const PACKAGE_NAME = /^(?:@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*$/i;

const unquote = (value) => value.trim().replace(/^(["'])(.*)\1$/, "$2");

function parseVersion(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)/.exec(version);
  if (!match) throw new Error(`not a version: ${version}`);
  return match.slice(1).map(Number);
}

function compareVersions(a, b) {
  const [left, right] = [parseVersion(a), parseVersion(b)];
  const index = left.findIndex((part, i) => part !== right[i]);
  return index === -1 ? 0 : left[index] - right[index];
}

/** Two versions one caret range can hold: same major, or same 0.x minor. */
function sameLine(a, b) {
  const [left, right] = [parseVersion(a), parseVersion(b)];
  return left[0] === right[0] && (left[0] > 0 || left[1] === right[1]);
}

/** The `{ name, version }` pairs of a Dependabot commit message's metadata. */
export function updatedDependencies(message) {
  const updates = [];
  for (const line of message.split("\n")) {
    const [field, ...rest] = line.replace("- ", "").trim().split(": ");
    const value = rest.join(": ");
    if (field === "dependency-name") updates.push({ name: unquote(value) });
    else if (field === "dependency-version")
      updates.at(-1).version = unquote(value);
  }
  if (updates.length === 0) {
    throw new Error("the commit message names no updated dependencies");
  }
  for (const { name, version } of updates) {
    if (!PACKAGE_NAME.test(name) || !version) {
      throw new Error(`unreadable update in the commit message: ${name}`);
    }
  }
  return updates;
}

function section(lockfile, name) {
  const lines = lockfile.split("\n");
  const start = lines.indexOf(`${name}:`);
  if (start === -1) return [];
  const length = lines.slice(start + 1).findIndex((line) => /^\S/.test(line));
  return lines.slice(start + 1, length === -1 ? undefined : start + 1 + length);
}

/** Every version of `name` the lockfile's `packages` section holds. */
export function lockedVersions(lockfile, name) {
  return section(lockfile, "packages")
    .map((line) => /^ {2}(\S.*):$/.exec(line)?.[1])
    .filter(Boolean)
    .map(unquote)
    .filter((id) => id.startsWith(`${name}@`))
    .map((id) => id.slice(name.length + 1));
}

/** The range an override holds `name` to, if there is one. */
export function overrideOf(lockfile, name) {
  for (const line of section(lockfile, "overrides")) {
    const match = /^ {2}(\S+): (.+)$/.exec(line);
    if (match && unquote(match[1]) === name) return unquote(match[2]);
  }
  return undefined;
}

/**
 * The updates the lockfile does not carry: no version reaches the requested
 * one, or an older version of the same release line is still there.
 */
export function pendingUpdates(lockfile, updates) {
  return updates.filter(({ name, version }) => {
    const locked = lockedVersions(lockfile, name);
    return (
      !locked.some((found) => compareVersions(found, version) >= 0) ||
      locked.some(
        (found) =>
          sameLine(found, version) && compareVersions(found, version) < 0
      )
    );
  });
}

/** One line per update that did not land, naming the override to raise. */
export function pendingReport(lockfile, pending) {
  return pending.map(({ name, version }) => {
    const locked = lockedVersions(lockfile, name).join(", ") || "nothing";
    const override = overrideOf(lockfile, name);
    const cause = override
      ? `pnpm-workspace.yaml overrides it to ${override}`
      : "a dependency's own range holds it back; add an override to pnpm-workspace.yaml";
    return `${name} ${version} did not land, ${LOCKFILE} has ${locked}: ${cause}`;
  });
}

function rewriteLockfile(root = REPO_ROOT) {
  const git = (...args) =>
    execFileSync(gitBinary(), args, {
      cwd: root,
      encoding: "utf8",
      maxBuffer: Infinity,
    });
  const pnpm = resolvePnpm(root);
  // Resolution only: no package scripts run and nothing is linked.
  const resolveOnly = (...args) =>
    execFileSync(
      pnpm.command,
      [...pnpm.args, ...args, "--lockfile-only", "--ignore-scripts"],
      { cwd: root, env: pnpm.env, stdio: "inherit" }
    );
  const file = join(root, LOCKFILE);
  const pendingOf = (updates) =>
    pendingUpdates(readFileSync(file, "utf8"), updates);

  const updates = updatedDependencies(git("log", "-1", "--format=%B"));
  writeFileSync(file, git("show", `HEAD^:${LOCKFILE}`));
  resolveOnly("install", "--no-frozen-lockfile");
  const behind = pendingOf(updates);
  if (behind.length) {
    const names = [...new Set(behind.map(({ name }) => name))];
    resolveOnly("update", "-r", "--depth", "Infinity", "--no-save", ...names);
  }
  const pending = pendingOf(updates);
  return pendingReport(readFileSync(file, "utf8"), pending);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const report = rewriteLockfile();
  for (const line of report) console.error(`::error::${line}`);
  if (report.length) process.exitCode = 1;
}
