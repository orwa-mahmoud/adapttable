import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { listPackages, REPO_ROOT } from "./packages.mjs";

test("the bug form offers every published package", () => {
  const form = readFileSync(
    join(REPO_ROOT, ".github", "ISSUE_TEMPLATE", "bug_report.yml"),
    "utf8"
  );
  const offered = [...form.matchAll(/^ +- "(@adapttable\/[^"]+)"$/gm)].map(
    ([, name]) => name
  );
  const published = listPackages()
    .map(({ dir }) =>
      JSON.parse(readFileSync(join(dir, "package.json"), "utf8"))
    )
    .filter((manifest) => !manifest.private)
    .map((manifest) => manifest.name);
  assert.deepEqual(offered.sort(), published.sort());
});
