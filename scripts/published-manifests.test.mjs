import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { trimManifests } from "./published-manifests.mjs";

test("drops devDependencies from published packages and nothing else", (t) => {
  const root = mkdtempSync(join(tmpdir(), "manifests-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = (name) => join(root, "packages", "react", name, "package.json");
  const add = (name, manifest) => {
    mkdirSync(join(root, "packages", "react", name), { recursive: true });
    writeFileSync(file(name), JSON.stringify({ name, ...manifest }));
  };
  const read = (name) => JSON.parse(readFileSync(file(name), "utf8"));
  const kit = {
    version: "1.0.0",
    dependencies: { core: "workspace:^" },
    peerDependencies: { react: ">=18" },
  };
  add("kit", { ...kit, devDependencies: { tool: "4" } });
  add("bare", {});
  add("inner", { private: true, devDependencies: { tool: "1" } });

  assert.deepEqual(trimManifests(root), ["kit"]);
  assert.deepEqual(read("kit"), { name: "kit", ...kit });
  assert.deepEqual(read("inner").devDependencies, { tool: "1" });
});
