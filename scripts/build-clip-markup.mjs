/**
 * Write the clips into the READMEs.
 *
 *   node scripts/build-clip-markup.mjs
 *
 * Every README with a `<!-- clips: … -->` block gets that block written from
 * `scripts/clips.json`. Run it after clips are recorded; the script tests
 * fail when a README and the record differ.
 */
import { globSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { readManifest } from "./clips/manifest.mjs";
import { withReadmeClips } from "./clips/markup.mjs";
import { REPO_ROOT } from "./clips/paths.mjs";

/**
 * The READMEs that can show clips: the repository's and each package's.
 *
 * @param {string} [root]
 * @returns {string[]} Paths below the root.
 */
export const readmeFiles = (root = REPO_ROOT) =>
  ["README.md", ...globSync("packages/*/*/README.md", { cwd: root })].sort();

function writeReadmes() {
  const manifest = readManifest();
  let written = 0;
  for (const file of readmeFiles()) {
    const path = join(REPO_ROOT, file);
    const before = readFileSync(path, "utf8");
    const after = withReadmeClips(before, manifest);
    if (after === before) continue;
    writeFileSync(path, after);
    written += 1;
  }
  console.log(`clips written into ${String(written)} README file(s)`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) writeReadmes();
