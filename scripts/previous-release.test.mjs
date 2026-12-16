import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { previousRelease } from "./previous-release.mjs";

const tag = (version) => `@adapttable/core@${version}`;

describe("previousRelease", () => {
  it("takes the newest release below the current version, by number", () => {
    const tags = ["4.9.0", "4.10.0", "5.0.0", "4.2.11"].map(tag);
    assert.equal(previousRelease(tags, "5.0.0"), tag("4.10.0"));
  });

  it("skips prereleases and other packages", () => {
    const tags = [tag("5.0.0-next.3"), "@adapttable/react@4.9.9", tag("4.5.1")];
    assert.equal(previousRelease(tags, "5.0.0"), tag("4.5.1"));
  });

  it("fails when no earlier release is tagged", () => {
    assert.throws(() => previousRelease([tag("5.0.0")], "5.0.0"), /5\.0\.0/);
    assert.throws(() => previousRelease([], "5.0.0"), /among 0 tags/);
  });
});
