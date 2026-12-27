/**
 * Leave out of each package's manifest what only this repository reads.
 *
 * `npm install` never installs a dependency's `devDependencies`, so a
 * published manifest needs none. The release job runs this between the build
 * and the publish, on its own checkout.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { listPackages, REPO_ROOT } from "./packages.mjs";

/**
 * Drop `devDependencies` from every package that is published.
 *
 * @param {string} [root] repository root, for fixtures
 * @returns {string[]} the names of the packages whose manifest changed
 */
export function trimManifests(root = REPO_ROOT) {
  const changed = [];
  for (const { dir } of listPackages(root)) {
    const file = join(dir, "package.json");
    const manifest = JSON.parse(readFileSync(file, "utf8"));
    if (manifest.private || !manifest.devDependencies) continue;
    delete manifest.devDependencies;
    writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
    changed.push(manifest.name);
  }
  return changed;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  if (!process.env.CI) {
    console.error(
      "published-manifests: edits every package.json, so it runs only in the release job (CI)."
    );
    process.exit(1);
  }
  const changed = trimManifests();
  console.log(
    `published-manifests: trimmed ${String(changed.length)} manifests`
  );
}
