/**
 * Every value `migrate-v5` routes off `@adapttable/core` is served by the entry
 * the route names and is no longer a value on the main entry, so a migrated
 * import resolves and a missed one fails to compile. Reads the built entries,
 * so it skips until `@adapttable/core` is built; CI runs it in the job that
 * builds.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import { CORE_V5_MOVES } from "../packages/shared/cli/src/migrateV5Moves.ts";
import { REMOVED_IN_V6 } from "../packages/shared/cli/src/removedInV6.test-utils.ts";

const CORE = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "packages",
  "shared",
  "core"
);
const { exports: EXPORTS } = JSON.parse(
  readFileSync(join(CORE, "package.json"), "utf8")
);

/** The built ESM module a `@adapttable/core` specifier resolves to. */
async function loadEntry(specifier) {
  const subpath =
    specifier === "@adapttable/core"
      ? "."
      : `./${specifier.slice("@adapttable/core/".length)}`;
  const target = EXPORTS[subpath];
  assert.ok(target, `${specifier} is not in @adapttable/core's exports map`);
  const file =
    typeof target === "string"
      ? target
      : (target.import?.default ?? target.import ?? target.default);
  return import(pathToFileURL(join(CORE, file)).href);
}

const UNBUILT = existsSync(join(CORE, "dist", "index.js"))
  ? false
  : "needs @adapttable/core built";

for (const [entry, names] of Object.entries(CORE_V5_MOVES)) {
  test(
    `migrate-v5 routes to ${entry} only what it serves`,
    { skip: UNBUILT },
    async () => {
      const main = await loadEntry("@adapttable/core");
      const served = await loadEntry(entry);
      const missing = names.filter(
        (name) => !(name in served) && !REMOVED_IN_V6.has(name)
      );
      assert.deepEqual(
        missing,
        [],
        `${entry} does not export these routed values`
      );
      const left = names.filter((name) => name in main);
      assert.deepEqual(
        left,
        [],
        "these routed values are still on @adapttable/core"
      );
    }
  );
}
