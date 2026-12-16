/**
 * The release before the one this checkout carries, as its git tag.
 *
 * The nightly performance check builds that release beside the checkout and
 * measures both on one runner. Versions come from `@adapttable/core`, which
 * every release of the table ships.
 *
 *   git tag --list '@adapttable/core@*' | node scripts/previous-release.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { text } from "node:stream/consumers";
import { pathToFileURL } from "node:url";

import { packageRel, REPO_ROOT } from "./packages.mjs";

const RELEASE_TAG = /^@adapttable\/core@(\d+)\.(\d+)\.(\d+)$/;

function compareVersions(a, b) {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

/** The newest stable core tag below `current`; prereleases are not releases. */
export function previousRelease(tags, current) {
  const limit = current.split("-")[0].split(".").map(Number);
  const [newest] = tags
    .map((tag) => RELEASE_TAG.exec(tag.trim()))
    .filter(Boolean)
    .map((match) => ({ tag: match[0], version: match.slice(1).map(Number) }))
    .filter(({ version }) => compareVersions(version, limit) < 0)
    .sort((a, b) => compareVersions(b.version, a.version));
  if (!newest) {
    throw new Error(
      `no @adapttable/core release tag below ${current} among ${tags.length} tags`
    );
  }
  return newest.tag;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const manifest = join(REPO_ROOT, packageRel("core"), "package.json");
  const { version } = JSON.parse(readFileSync(manifest, "utf8"));
  const tags = (await text(process.stdin)).split("\n").filter(Boolean);
  console.log(previousRelease(tags, version));
}
