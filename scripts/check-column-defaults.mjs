#!/usr/bin/env node
/**
 * Teaching material writes a column's `header` or `accessor` only when it
 * changes something.
 *
 * Readers copy the READMEs, docs, examples, starters and showcase demos, and
 * the CLI scaffolds its starter from package source. A column there that
 * spells out `header: "Name"` for `key: "name"`, or `accessor: (row) =>
 * row.name`, teaches that both are required when the table derives both from
 * the key. Tests are out of scope: they assert on these values on purpose.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

import { restatedColumnDefaults } from "./column-default-rules.mjs";
import { REPO_ROOT } from "./packages.mjs";

const SCANNED = /\.(md|ts|tsx|vue|js|mjs|html)$/;
const SKIPPED_DIRS = new Set([
  "node_modules",
  "dist",
  "coverage",
  ".astro",
  ".turbo",
  "test",
  "tests",
  "__tests__",
  "e2e",
  "browser",
]);
const TEST_FILE = /\.(?:test|spec)\.|test-utils|fixture|harness|conformance/;

/** Whether a repo-relative path is material a reader learns from. */
export function isTeachingFile(path) {
  if (!SCANNED.test(path) || TEST_FILE.test(path)) return false;
  if (path.endsWith("CHANGELOG.md")) return false;
  if (!path.includes("/")) return path.endsWith(".md");
  return (
    /^(docs|examples|starters)\//.test(path) ||
    path.startsWith("apps/showcase/src/") ||
    /^packages\/.+\/README\.md$/.test(path) ||
    /^packages\/[^/]+\/[^/]+\/src\//.test(path)
  );
}

function* walk(root, dir = root) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIPPED_DIRS.has(entry.name) && !entry.name.startsWith("."))
        yield* walk(root, join(dir, entry.name));
    } else {
      const path = relative(root, join(dir, entry.name)).split(sep).join("/");
      if (isTeachingFile(path)) yield path;
    }
  }
}

/**
 * Every restated default under `root`, by file.
 *
 * @param {string} root - Repository root.
 */
export function findRestatedDefaults(root = REPO_ROOT) {
  const found = [];
  for (const path of walk(root))
    for (const hit of restatedColumnDefaults(
      readFileSync(join(root, path), "utf8"),
      { markdown: path.endsWith(".md") }
    ))
      found.push({ path, ...hit });
  return found;
}

if (import.meta.main) {
  const found = findRestatedDefaults(process.argv[2] ?? REPO_ROOT);
  if (found.length === 0) {
    console.log("Column defaults: no example restates a header or accessor.");
    process.exit(0);
  }
  console.error("Column examples restate what the key already gives:\n");
  for (const hit of found)
    console.error(`  ${hit.path}:${hit.line}  ${hit.key}  ${hit.written}`);
  console.error(
    `\n${found.length} problem(s). Drop a header that equals the humanized key and an accessor that only reads the key; write them when they change the caption or the value.`
  );
  process.exit(1);
}
