/**
 * The focused core entries, from the tarball a consumer installs.
 *
 * Same-install aliases are one function. A second installed copy is a
 * different instance: identity is not promised across versions. ESM and
 * CommonJS both resolve, and a type-only import typechecks.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import { pathToFileURL } from "node:url";

import { packageDir } from "./packages.mjs";
import { packedConsumer } from "./packed-consumers.mjs";

const SUBPATHS = ["engine", "grouping", "editing", "selection"];

/**
 * A code-split barrel points at chunks, and those chunks carry the maps; an
 * entry no other entry shares is one file with its own map.
 */
function assertChunkMaps(file, pattern, mapSuffix) {
  const text = readFileSync(file, "utf8");
  const seen = new Set();
  for (const match of text.matchAll(pattern)) {
    const specifier = match[1];
    if (seen.has(specifier)) continue;
    seen.add(specifier);
    const base = specifier.replace(/\.(?:js|cjs)$/, "").slice(2);
    const map = join(file, "..", `${base}${mapSuffix}`);
    assert.equal(existsSync(map), true, `${file} -> ${base}${mapSuffix}`);
  }
  if (seen.size === 0) {
    const own = file.replace(/\.(?:d\.ts|js|cjs)$/, mapSuffix);
    assert.equal(existsSync(own), true, `${file} -> ${own}`);
  }
}

/** Packs core's build; CI runs this in the job that builds. */
const UNBUILT = existsSync(join(packageDir("core"), "dist/index.js"))
  ? false
  : "needs @adapttable/core built";

describe("focused core entries from a tarball", { skip: UNBUILT }, () => {
  const consumer = packedConsumer(["core"]);
  const root = join(consumer.dir, "node_modules/@adapttable/core");

  it("resolves ESM and CommonJS, and keeps same-install aliases identical", async () => {
    const main = await import(pathToFileURL(join(root, "dist/index.js")).href);
    const engine = await import(
      pathToFileURL(join(root, "dist/engine.js")).href
    );
    const grouping = await import(
      pathToFileURL(join(root, "dist/grouping.js")).href
    );
    const editing = await import(
      pathToFileURL(join(root, "dist/editing.js")).href
    );
    const selection = await import(
      pathToFileURL(join(root, "dist/selection.js")).href
    );
    assert.equal(typeof engine.createTableEngine, "function");
    assert.equal(main.createTableEngine, undefined);
    assert.equal(engine.createBasicTableEngine, main.createBasicTableEngine);
    assert.equal(typeof grouping.buildGroupedFlatModel, "function");
    assert.equal(typeof editing.createCellEditSession, "function");
    assert.equal(typeof selection.createAllMatchingScope, "function");
    for (const name of [
      "buildGroupedFlatModel",
      "createCellEditSession",
      "createAllMatchingScope",
    ])
      assert.equal(name in main, false, name);
    assert.equal("createIncrementalView" in engine, false);

    const require = createRequire(join(consumer.dir, "package.json"));
    for (const subpath of SUBPATHS) {
      const loaded = require(`@adapttable/core/${subpath}`);
      assert.equal(typeof loaded, "object", subpath);
      assert.ok(Object.keys(loaded).length > 0, subpath);
    }
    assert.equal(
      require("@adapttable/core/engine").createBasicTableEngine,
      require("@adapttable/core").createBasicTableEngine
    );
  });

  it("does not share function identity across two installed copies", async () => {
    const nested = join(consumer.dir, "app/node_modules/@adapttable/core");
    cpSync(root, nested, { recursive: true });
    const manifest = JSON.parse(
      readFileSync(join(nested, "package.json"), "utf8")
    );
    manifest.version = "0.0.0-other";
    writeFileSync(join(nested, "package.json"), JSON.stringify(manifest));
    const installed = await import(
      pathToFileURL(join(root, "dist/engine.js")).href
    );
    const other = await import(
      pathToFileURL(join(nested, "dist/engine.js")).href
    );
    assert.notEqual(other.createTableEngine, installed.createTableEngine);
    assert.equal(typeof other.createTableEngine, "function");
  });

  it("ships sourcemaps, declarations and the documented runtime floor", () => {
    const manifest = JSON.parse(
      readFileSync(join(root, "package.json"), "utf8")
    );
    assert.equal(manifest.sideEffects, false);
    assert.equal(manifest.engines.node, ">=22.12.0");
    for (const subpath of [".", ...SUBPATHS.map((name) => `./${name}`)]) {
      assert.equal(
        manifest.exports[subpath].import.default.endsWith(".js"),
        true
      );
      assert.equal(
        manifest.exports[subpath].require.default.endsWith(".cjs"),
        true
      );
    }
    for (const name of SUBPATHS) {
      const dist = join(root, "dist");
      assert.equal(
        existsSync(join(dist, `${name}.d.ts`)),
        true,
        `${name}.d.ts`
      );
      assert.equal(
        existsSync(join(dist, `${name}.d.cts`)),
        true,
        `${name}.d.cts`
      );
      assert.equal(existsSync(join(dist, `${name}.css`)), false, `${name}.css`);
      assertChunkMaps(
        join(dist, `${name}.js`),
        /from "(\.\/[^"]+\.js)"/g,
        ".js.map"
      );
      assertChunkMaps(
        join(dist, `${name}.cjs`),
        /require\("(\.\/[^"]+\.cjs)"\)/g,
        ".cjs.map"
      );
      assertChunkMaps(
        join(dist, `${name}.d.ts`),
        /from "(\.\/[^"]+\.js)"/g,
        ".d.ts.map"
      );
    }
  });

  it("runs the documented constructors and a feature plan from the tarball", () => {
    const source = [
      `import { planFeatureRegistration } from "@adapttable/core/binding";`,
      `import { createBasicTableEngine, createTableEngine } from "@adapttable/core/engine";`,
      `import assert from "node:assert/strict";`,
      ``,
      `const rows = [`,
      `  { id: "1", name: "Grace" },`,
      `  { id: "2", name: "Ada" },`,
      `];`,
      `const columns = [{ key: "name", header: "Name", sortable: true }];`,
      `const rowKey = (row) => row.id;`,
      `const basic = createBasicTableEngine({ data: rows, columns, rowKey });`,
      `basic.dispatch({ type: "setSortLevels", levels: [{ key: "name", dir: "asc" }] });`,
      `assert.deepEqual(basic.rows("full").map(rowKey), ["2", "1"]);`,
      `basic.subscribe("all", () => {`,
      `  throw new Error("subscriber");`,
      `});`,
      `assert.throws(() => basic.dispatch({ type: "setSearch", search: "Ada" }));`,
      `assert.equal(basic.snapshot().search, "Ada");`,
      `assert.deepEqual(basic.rows("full").map(rowKey), ["2"]);`,
      `basic.dispose();`,
      `const full = createTableEngine({ data: rows, columns, rowKey });`,
      `full.dispatch({ type: "setSortLevels", levels: [{ key: "name", dir: "asc" }] });`,
      `assert.deepEqual(full.rows("full").map(rowKey), ["2", "1"]);`,
      `full.dispose();`,
      `const plan = planFeatureRegistration(`,
      `  [],`,
      `  [{ id: "notes", feature: { id: "notes" } }],`,
      `  (current, next) => current === next`,
      `);`,
      `assert.deepEqual(plan.release, []);`,
      `assert.deepEqual(plan.mount.map((entry) => entry.id), ["notes"]);`,
      ``,
    ].join("\n");
    writeFileSync(join(consumer.dir, "composition.mjs"), source);
    execFileSync(process.execPath, [join(consumer.dir, "composition.mjs")], {
      cwd: consumer.dir,
      stdio: "pipe",
    });
    assert.equal(existsSync(join(consumer.dir, "composition.mjs")), true);
  });

  it("typechecks a type-only import of each new entry", () => {
    const source = [
      `import type { TableEngine } from "@adapttable/core/engine";`,
      `import type { GroupedFlatEntry } from "@adapttable/core/grouping";`,
      `import type { CellEditSession } from "@adapttable/core/editing";`,
      `import type { SelectionContribution } from "@adapttable/core/selection";`,
      `export type Probe = {`,
      `  engine?: TableEngine<{ id: string }>;`,
      `  group?: GroupedFlatEntry<{ id: string }>;`,
      `  edit?: CellEditSession<{ id: string }>;`,
      `  selection?: SelectionContribution;`,
      `};`,
      ``,
    ].join("\n");
    writeFileSync(join(consumer.dir, "probe.ts"), source);
    writeFileSync(
      join(consumer.dir, "tsconfig.json"),
      JSON.stringify(
        {
          compilerOptions: {
            module: "nodenext",
            moduleResolution: "nodenext",
            strict: true,
            noEmit: true,
            skipLibCheck: true,
          },
          files: ["probe.ts"],
        },
        null,
        2
      )
    );
    execFileSync(
      join(process.cwd(), "node_modules/.bin/tsc"),
      ["--project", join(consumer.dir, "tsconfig.json")],
      { stdio: "pipe" }
    );
    assert.equal(existsSync(join(consumer.dir, "probe.ts")), true);
  });

  after(() => {
    assert.equal(existsSync(consumer.dir), true);
    consumer.dispose();
  });
});
