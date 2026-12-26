import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import {
  BUILD_OUTPUTS,
  COPY_KIT,
  copyOf,
  EDITS,
  OWN_FILES,
  sharedFiles,
  SOURCE_KIT,
} from "./angular-bootstrap-shared.mjs";

describe("the files both Angular Bootstrap kits share", () => {
  it("are the same source in both kits", async () => {
    const stale = [];
    for (const file of sharedFiles()) {
      const copy = path.join(COPY_KIT, file);
      const same =
        existsSync(copy) && readFileSync(copy, "utf8") === (await copyOf(file));
      if (!same) stale.push(file);
    }
    assert.deepEqual(
      stale,
      [],
      "run `node scripts/angular-bootstrap-shared.mjs`"
    );
  });

  it("reach neither kit's own library", async () => {
    for (const file of sharedFiles()) {
      if (Object.hasOwn(EDITS, file)) continue;
      assert.doesNotMatch(
        await copyOf(file),
        /from "(?:@ngx-bootstrap|ngx-bootstrap)\//u,
        `${file} imports a Bootstrap library: list it in OWN_FILES`
      );
    }
  });

  it("list only files that exist, and edits only of shared ones", () => {
    for (const file of OWN_FILES) {
      if (BUILD_OUTPUTS.includes(file)) continue;
      assert.ok(existsSync(path.join(SOURCE_KIT, file)), file);
    }
    const shared = new Set(sharedFiles());
    for (const file of Object.keys(EDITS)) assert.ok(shared.has(file), file);
  });
});
