import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  lockedVersions,
  overrideOf,
  pendingReport,
  pendingUpdates,
  updatedDependencies,
} from "./dependabot-lockfile.mjs";

const MESSAGE = `build(deps-dev): bump the security group with 2 updates

---
updated-dependencies:
- dependency-name: vite
  dependency-version: 8.3.7
  dependency-type: direct:development
- dependency-name: "@angular/router"
  dependency-version: 22.2.1
...

Signed-off-by: dependabot[bot] <support@github.com>
`;

const lockfile = (ids, overrides = []) =>
  [
    "lockfileVersion: '9.0'",
    "",
    "overrides:",
    ...overrides.map((line) => `  ${line}`),
    "",
    "packages:",
    "",
    ...ids.flatMap((id) => [`  ${id}:`, "    resolution: {}", ""]),
    "snapshots:",
    "",
    "  vite@1.0.0(peer@2.0.0):",
    "    dependencies: {}",
    "",
  ].join("\n");

describe("updatedDependencies", () => {
  it("reads every named package with its version", () => {
    assert.deepEqual(updatedDependencies(MESSAGE), [
      { name: "vite", version: "8.3.7" },
      { name: "@angular/router", version: "22.2.1" },
    ]);
  });

  it("rejects a message without updates, and a name that is not a package", () => {
    assert.throws(() => updatedDependencies("bump things"), /names no updated/);
    assert.throws(
      () =>
        updatedDependencies(
          "- dependency-name: --global\n  dependency-version: 1.0.0"
        ),
      /unreadable update/
    );
  });
});

describe("pendingUpdates", () => {
  const update = [{ name: "vite", version: "8.3.7" }];

  it("accepts the requested version or a newer one", () => {
    assert.deepEqual(pendingUpdates(lockfile(["vite@8.3.7"]), update), []);
    assert.deepEqual(pendingUpdates(lockfile(["vite@8.4.0"]), update), []);
  });

  it("reports an older copy left beside the updated one", () => {
    const left = lockfile(["vite@8.3.5", "vite@8.3.7", "vite@8.4.4"]);
    assert.deepEqual(pendingUpdates(left, update), update);
  });

  it("reports a package that never moved, or left the lockfile", () => {
    assert.deepEqual(pendingUpdates(lockfile(["vite@8.3.5"]), update), update);
    assert.deepEqual(
      pendingUpdates(lockfile(["vitest@9.0.0"]), update),
      update
    );
  });

  it("leaves other release lines alone", () => {
    assert.deepEqual(
      pendingUpdates(lockfile(["vite@6.4.6", "vite@8.3.7"]), update),
      []
    );
    const sharp = [{ name: "sharp", version: "0.35.5" }];
    assert.deepEqual(
      pendingUpdates(lockfile(["sharp@0.34.1", "sharp@0.35.5"]), sharp),
      []
    );
  });
});

describe("pendingReport", () => {
  it("names the override that holds an update back", () => {
    const held = lockfile(
      ["'@nuxt/schema@4.6.4'"],
      ["'@nuxt/schema': 4.6.4", "glob@10: ^14.0.6"]
    );
    assert.deepEqual(lockedVersions(held, "@nuxt/schema"), ["4.6.4"]);
    assert.equal(overrideOf(held, "glob"), undefined);
    const [line] = pendingReport(held, [
      { name: "@nuxt/schema", version: "4.6.5" },
    ]);
    assert.match(line, /@nuxt\/schema 4\.6\.5 did not land/);
    assert.match(line, /has 4\.6\.4: .*overrides it to 4\.6\.4/);
  });
});
