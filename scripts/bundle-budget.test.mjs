import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { pathToFileURL } from "node:url";

import { Rolldown } from "tsdown";

import {
  accountOutputs,
  declarationSource,
  emittedLedger,
  entryModule,
  fixtureCeilings,
  holdsApplication,
  inspectOutputs,
  measure,
  requestedCases,
  selectFixtures,
  withoutComments,
} from "./bundle-budget.mjs";
import { ceilingOf, withCeilings, writeCeilings } from "./bundle-ceilings.mjs";
import { caseId, FIXTURES } from "./consumer-fixtures.mjs";
import { ESBUILD_CASES } from "./esbuild-budget.mjs";
import { KITS } from "./kits.mjs";
import { vueNativeConsumerConfig } from "./vue-native-consumer.mjs";

let dir;

before(() => {
  dir = mkdtempSync(join(tmpdir(), "adapttable-budget-test-"));
});

after(() => {
  rmSync(dir, { recursive: true, force: true });
});

function write(files) {
  for (const [name, source] of Object.entries(files)) {
    writeFileSync(join(dir, name), source);
  }
}

/** Minified and readable builds of one graph, the same pair `measure` makes. */
async function rolldownBuild(input) {
  const bundle = await Rolldown.rolldown({ input, logLevel: "silent" });
  try {
    const [min, readable] = await Promise.all([
      bundle.generate({ format: "esm", minify: true }),
      bundle.generate({ format: "esm" }),
    ]);
    return { min: min.output, readable: readable.output };
  } finally {
    await bundle.close();
  }
}

async function viteBuild(input, minify) {
  const fromRoot = createRequire(import.meta.url);
  const fromVue = createRequire(fromRoot.resolve("@vitejs/plugin-vue"));
  const { build } = await import(pathToFileURL(fromVue.resolve("vite")).href);
  const result = await build(vueNativeConsumerConfig(input, dir, minify, []));
  return (Array.isArray(result) ? result : [result]).flatMap(
    (bundle) => bundle.output
  );
}

const sum = (ledger, key) =>
  ledger.reduce((total, file) => total + file[key], 0);

const LAZY_ENTRY = {
  "lazy-entry.js": [
    'export const base = "base table";',
    'export const loadFirst = () => import("./lazy-first.js");',
    'export const loadSecond = () => import("./lazy-second.js");',
  ].join("\n"),
  "lazy-first.js": 'export function lazyFirst() { return "first".repeat(40); }',
  "lazy-second.js":
    'export function plantedLeakMarker() { return "leak".repeat(40); }',
};

describe("emitted-file accounting", () => {
  it("fails a planted leak in a second lazy chunk and counts that chunk in total", async () => {
    write(LAZY_ENTRY);
    const { min, readable } = await rolldownBuild(join(dir, "lazy-entry.js"));
    const fixture = { absent: ["plantedLeakMarker"], present: ["lazyFirst"] };

    // The first emitted file is the entry; the leak is two chunks away.
    assert.doesNotMatch(readable[0].code, /plantedLeakMarker/);
    assert.deepEqual(inspectOutputs(fixture, readable), {
      leaked: ["plantedLeakMarker"],
      missing: [],
    });

    const accounted = accountOutputs(min, readable);
    const lazy = accounted.ledger.filter((file) => file.phase === "lazy");
    assert.equal(lazy.length, 2);
    assert.equal(accounted.lazy.files, 2);
    assert.equal(accounted.total.files, accounted.ledger.length);
    assert.equal(accounted.total.gzipBytes, sum(accounted.ledger, "gzipBytes"));
    assert.equal(
      accounted.total.gzipBytes,
      accounted.initial.gzipBytes + accounted.lazy.gzipBytes
    );
    assert.ok(accounted.lazy.gzipBytes > 0);
    assert.ok(accounted.total.rawBytes > accounted.total.minBytes);
  });

  it("allows the default window markers in a lazy chunk and rejects them in the first load", async () => {
    write({
      "window-entry.js":
        'export const table = 1;\nexport const load = () => import("./window-lazy.js");\n',
      "window-lazy.js":
        "export function useVirtualizer() { return 1; }\nexport function coreVirtualize() { return 1; }\n",
    });
    const { readable } = await rolldownBuild(join(dir, "window-entry.js"));
    assert.deepEqual(
      inspectOutputs(
        { absent: ["useVirtualizer", "coreVirtualize", "plantedLeakMarker"] },
        readable
      ).leaked,
      []
    );

    write({
      "window-entry.js":
        "export function useVirtualizer() { return 1; }\nexport const table = 1;\n",
    });
    const initial = await rolldownBuild(join(dir, "window-entry.js"));
    assert.deepEqual(
      inspectOutputs({ absent: ["useVirtualizer"] }, initial.readable).leaked,
      ["useVirtualizer"]
    );
  });

  it("measures every chunk of a real fixture, not only the first output", async () => {
    write(LAZY_ENTRY);
    const result = await measure(
      {
        name: "synthetic lazy",
        pkg: "core",
        code: `export * from ${JSON.stringify(join(dir, "lazy-entry.js"))};`,
        absent: ["plantedLeakMarker"],
      },
      dir
    );
    assert.deepEqual(result.leaked, ["plantedLeakMarker"]);
    assert.equal(result.lazy.files, 2);
    assert.equal(
      result.total.gzipBytes,
      result.initial.gzipBytes + result.lazy.gzipBytes
    );
    assert.deepEqual(result.entryImports, []);
    assert.equal(typeof result.buildMs, "number");
    assert.equal("parseMs" in result, false);
  });

  it("fails a planted leak in an emitted lazy stylesheet and counts it in total", async () => {
    write({
      "styled-entry.js": [
        "export const base = 1;",
        'export const load = () => import("./styled-lazy.js");',
      ].join("\n"),
      "styled-lazy.js": 'import "./styled-lazy.css";\nexport const lazy = 2;',
      "styled-lazy.css": ".planted-lazy-style { color: red; }\n",
    });
    const input = join(dir, "styled-entry.js");
    const [min, readable] = await Promise.all([
      viteBuild(input, true),
      viteBuild(input, false),
    ]);
    const fixture = { absentCss: ["planted-lazy-style"] };
    assert.deepEqual(inspectOutputs(fixture, readable).leaked, [
      "CSS planted-lazy-style",
    ]);

    const accounted = accountOutputs(min, readable);
    const sheet = accounted.ledger.find((file) =>
      file.fileName.endsWith(".css")
    );
    assert.ok(sheet, "the stylesheet is in the ledger");
    assert.equal(sheet.phase, "lazy");
    assert.ok(sheet.gzipBytes > 0);
    assert.equal(accounted.total.gzipBytes, sum(accounted.ledger, "gzipBytes"));
    assert.ok(accounted.lazy.gzipBytes >= sheet.gzipBytes);
  });

  it("matches markers against code, not the doc comments that name them", () => {
    const code = withoutComments(
      "/**\n * Composes {@link createGridFocusController}.\n */\n// createTableEngine\nconst kept = createGridFocus();\n"
    );
    assert.doesNotMatch(code, /createGridFocusController|createTableEngine/);
    assert.match(code, /createGridFocus\(\)/);
  });

  it("counts lazy locale presets as their largest one, not their sum", () => {
    const preset = (fileName, code) => ({
      type: "chunk",
      fileName,
      isEntry: false,
      imports: [],
      dynamicImports: [],
      moduleIds: [
        `/app/node_modules/@adapttable/i18n/dist/locales/${fileName}`,
      ],
      code,
    });
    const output = [
      {
        type: "chunk",
        fileName: "entry.js",
        isEntry: true,
        imports: [],
        dynamicImports: ["ar-1.js", "de-1.js"],
        moduleIds: ["/app/entry.js"],
        code: "export const a = 1;",
      },
      preset(
        "ar-1.js",
        `export const ar = ${JSON.stringify("ar ".repeat(400))};`
      ),
      preset("de-1.js", `export const de = "de";`),
    ];
    const ledger = emittedLedger(output);
    assert.deepEqual(
      ledger.map(({ fileName, alternative }) => [fileName, alternative]),
      [
        ["ar-1.js", "locale preset"],
        ["de-1.js", "locale preset"],
        ["entry.js", undefined],
      ]
    );
    const accounted = accountOutputs(output, output);
    const arabic = ledger.find((file) => file.fileName === "ar-1.js");
    assert.equal(accounted.lazy.files, 1);
    assert.equal(accounted.lazy.gzipBytes, arabic.gzipBytes);
  });

  it("counts one table half and one assistant half of a language, each its largest", () => {
    const half = (folder, fileName, size) => ({
      type: "chunk",
      fileName,
      isEntry: false,
      imports: [],
      dynamicImports: [],
      moduleIds: [
        `/app/node_modules/@adapttable/i18n/dist/${folder}/${fileName}`,
      ],
      code: `export const strings = ${JSON.stringify(fileName.repeat(size))};`,
    });
    const output = [
      {
        type: "chunk",
        fileName: "entry.js",
        isEntry: true,
        imports: [],
        dynamicImports: ["ar-t.js", "de-t.js", "ar-a.js", "de-a.js"],
        moduleIds: ["/app/entry.js"],
        code: "export const a = 1;",
      },
      half("table", "ar-t.js", 400),
      half("table", "de-t.js", 10),
      half("assistant", "ar-a.js", 10),
      half("assistant", "de-a.js", 300),
    ];
    const ledger = emittedLedger(output);
    assert.deepEqual(
      ledger.map(({ fileName, alternative }) => [fileName, alternative]),
      [
        ["ar-a.js", "locale assistant strings"],
        ["ar-t.js", "locale table strings"],
        ["de-a.js", "locale assistant strings"],
        ["de-t.js", "locale table strings"],
        ["entry.js", undefined],
      ]
    );
    const accounted = accountOutputs(output, output);
    const sizeOf = (name) =>
      ledger.find((file) => file.fileName === name).gzipBytes;
    assert.equal(accounted.lazy.files, 2);
    assert.equal(
      accounted.lazy.gzipBytes,
      sizeOf("ar-t.js") + sizeOf("de-a.js")
    );
  });

  it("counts a preset's chunk as that preset, with the strings it spreads", () => {
    const presetDir = "/app/node_modules/@adapttable/i18n/dist/locales";
    const output = [
      {
        type: "chunk",
        fileName: "entry.js",
        isEntry: true,
        imports: [],
        dynamicImports: ["en-1.js", "ar-1.js"],
        moduleIds: ["/app/entry.js"],
        code: "export const a = 1;",
      },
      {
        type: "chunk",
        fileName: "en-1.js",
        isEntry: false,
        imports: [],
        dynamicImports: [],
        facadeModuleId: `${presetDir}/en-1.js`,
        moduleIds: [
          "/app/node_modules/@adapttable/core/dist/labels-filterLabels-1.js",
          `${presetDir}/en-1.js`,
        ],
        code: `export const en = ${JSON.stringify("en ".repeat(200))};`,
      },
      {
        type: "chunk",
        fileName: "ar-1.js",
        isEntry: false,
        imports: [],
        dynamicImports: [],
        facadeModuleId: `${presetDir}/ar-1.js`,
        moduleIds: [`${presetDir}/ar-1.js`],
        code: `export const ar = ${JSON.stringify("ar ".repeat(400))};`,
      },
    ];
    const ledger = emittedLedger(output);
    const english = ledger.find((file) => file.fileName === "en-1.js");
    const arabic = ledger.find((file) => file.fileName === "ar-1.js");
    assert.equal(english.alternative, "locale preset");
    const accounted = accountOutputs(output, output);
    assert.equal(accounted.lazy.files, 1);
    assert.equal(
      accounted.lazy.gzipBytes,
      Math.max(english.gzipBytes, arabic.gzipBytes)
    );
  });

  it("counts an unclaimed stylesheet as initial and never counts sourcemaps", () => {
    const ledger = emittedLedger([
      {
        type: "chunk",
        fileName: "entry.js",
        isEntry: true,
        imports: ["vue"],
        dynamicImports: [],
        code: "export const a = 1;",
      },
      { type: "asset", fileName: "styles.css", source: ".a{color:red}" },
      { type: "asset", fileName: "entry.js.map", source: "{}" },
    ]);
    assert.deepEqual(
      ledger.map(({ fileName, phase }) => [fileName, phase]),
      [
        ["entry.js", "initial"],
        ["styles.css", "initial"],
      ]
    );
    assert.deepEqual(ledger[0].externalImports, ["vue"]);
  });

  it("lists each chunk's rendered modules by package path when asked", () => {
    const chunk = {
      type: "chunk",
      fileName: "entry.js",
      isEntry: true,
      imports: [],
      dynamicImports: [],
      code: "const a=1;const b=2;",
      modules: {
        "/work/consumer/node_modules/@adapttable/core/dist/index.js": {
          code: "const a=1;",
          renderedLength: 10,
        },
        "/work/consumer/node_modules/@adapttable/core/dist/unused.js": {
          code: null,
          renderedLength: 0,
        },
        "/work/consumer/entry.js": { code: "const b=2;", renderedLength: 10 },
      },
    };
    assert.equal(emittedLedger([chunk])[0].modules, undefined);
    const [entry] = emittedLedger([chunk], { modules: true });
    assert.deepEqual(
      entry.modules.map(({ id, bytes }) => [id, bytes]),
      [
        ["@adapttable/core/dist/index.js", 10],
        ["/work/consumer/entry.js", 10],
      ]
    );
    assert.ok(entry.modules.every((module) => module.gzipBytes > 0));
  });

  it("gives the same totals and ledger whatever order files are emitted in", async () => {
    write(LAZY_ENTRY);
    const { min, readable } = await rolldownBuild(join(dir, "lazy-entry.js"));
    assert.ok(min.length > 2);
    assert.deepEqual(
      accountOutputs([...min].reverse(), [...readable].reverse()),
      accountOutputs(min, readable)
    );
  });

  it("counts a chunk two entries share once", async () => {
    write({
      "shared.js": `export const shared = ${JSON.stringify("shared ".repeat(200))};`,
      "first.js":
        'import { shared } from "./shared.js";\nexport const first = shared + 1;',
      "second.js":
        'import { shared } from "./shared.js";\nexport const second = shared + 2;',
    });
    const { min, readable } = await rolldownBuild({
      first: join(dir, "first.js"),
      second: join(dir, "second.js"),
    });
    const accounted = accountOutputs(min, readable);
    const shared = accounted.ledger.filter(
      (file) => !file.isEntry && file.type === "chunk"
    );
    assert.equal(shared.length, 1, "rolldown split the shared module");
    assert.equal(accounted.total.files, 3);
    assert.equal(accounted.initial.files, 3);
    assert.equal(accounted.total.gzipBytes, sum(accounted.ledger, "gzipBytes"));
    const perEntryClosures = accounted.ledger
      .filter((file) => file.isEntry)
      .reduce(
        (total, entry) => total + entry.gzipBytes + shared[0].gzipBytes,
        0
      );
    assert.ok(accounted.total.gzipBytes < perEntryClosures);
  });

  it("refuses an output that emits one file name twice", () => {
    const chunk = {
      type: "chunk",
      fileName: "entry.js",
      isEntry: true,
      imports: [],
      dynamicImports: [],
      code: "",
    };
    assert.throws(() => emittedLedger([chunk, chunk]), /emitted twice/);
  });
});

describe("packed entry modules", () => {
  const install = {
    specifier: (folder, file) =>
      file === "index.js"
        ? `@adapttable/${folder}`
        : `@adapttable/${folder}/${file.replace(/\.js$/, "")}`,
  };

  it("names each fixture file by its public specifier", () => {
    const { code, imports } = entryModule(
      {
        name: "kit + feature",
        pkg: "mui",
        alsoEntryFile: "grouping.js",
        code: 'export { DataTable } from "PKG";\nexport * from "ALSO";\nexport { aggregate } from "@adapttable/react";',
      },
      install
    );
    assert.equal(
      code,
      'export { DataTable } from "@adapttable/mui";\nexport * from "@adapttable/mui/grouping";\nexport { aggregate } from "@adapttable/react";'
    );
    assert.deepEqual(imports, [
      "@adapttable/mui",
      "@adapttable/mui/grouping",
      "@adapttable/react",
    ]);
  });

  it("refuses a package token without a packed install", () => {
    assert.throws(
      () =>
        entryModule({
          name: "loose",
          pkg: "core",
          code: 'export * from "PKG";',
        }),
      /measure it from a packed install/
    );
  });

  it("type-checks barrels as namespaces so shared names stay unambiguous", () => {
    assert.equal(
      declarationSource(
        'export { DataTable } from "@adapttable/mui";\nexport * from "@adapttable/mui/a";\nexport * from "@adapttable/mui/b";'
      ),
      'export { DataTable } from "@adapttable/mui";\nexport * as star0 from "@adapttable/mui/a";\nexport * as star1 from "@adapttable/mui/b";'
    );
  });
});

describe("case selection", () => {
  it("reads repeated and comma-separated --case flags", () => {
    assert.deepEqual(
      requestedCases(["node", "x", "--case", "a", "--json", "--case=b,c"]),
      ["a", "b", "c"]
    );
    assert.deepEqual(requestedCases(["node", "x", "--json"]), []);
  });

  it("refuses a --case flag without an ID", () => {
    assert.throws(() => requestedCases(["--case"]), /needs a case ID/);
    assert.throws(
      () => requestedCases(["--case", "--json"]),
      /needs a case ID/
    );
    assert.throws(() => requestedCases(["--case="]), /needs a case ID/);
  });

  it("keeps full default coverage and fails on an unknown ID", () => {
    assert.equal(selectFixtures(FIXTURES, []), FIXTURES);
    assert.throws(
      () => selectFixtures(FIXTURES, ["mui-table", "no-such-case"]),
      /Unknown --case no-such-case/
    );
  });

  it("selects exactly the named cases in fixture order", () => {
    const picked = selectFixtures(FIXTURES, ["mui-table", "core-simple-table"]);
    assert.deepEqual(
      picked.map((fixture) => fixture.name),
      ["core · simple table", "mui · table"]
    );
  });

  it("gives every fixture a unique, stable kebab-case ID", () => {
    const ids = FIXTURES.map((fixture) => fixture.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const fixture of FIXTURES) {
      assert.match(fixture.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      assert.equal(fixture.id, caseId(fixture.name));
    }
    assert.equal(caseId("mui · + export"), "mui-plus-export");
    assert.equal(
      caseId("vue-unstyled · table + preset"),
      "vue-unstyled-table-plus-preset"
    );
  });
});

describe("ceilings", () => {
  it("holds every fixture to an initial and a total ceiling", () => {
    for (const fixture of FIXTURES) {
      const { initialKB, totalKB } = fixtureCeilings(fixture);
      assert.ok(initialKB > 0, fixture.name);
      assert.ok(totalKB >= initialKB, fixture.name);
    }
  });

  it("holds the two-bundler cases to a ceiling of the second bundler", () => {
    for (const fixture of FIXTURES) {
      assert.equal(
        "esbuildKB" in fixture,
        ESBUILD_CASES.has(fixture.name),
        fixture.name
      );
    }
  });

  it("holds each kit's plain and text-filter tables as complete applications", () => {
    const held = withCeilings(FIXTURES).filter(
      (fixture) => holdsApplication(fixture) || fixture.appKB
    );
    const folders = KITS.map(({ name }) => name);
    for (const kit of folders) {
      const own = held.filter((fixture) => fixture.pkg === kit);
      assert.ok(own.length >= 2, `${kit} has ${own.length} complete tables`);
      for (const { name, appKB, initialKB } of own)
        assert.ok(appKB > initialKB, `${name} has no application ceiling`);
    }
  });

  it("holds a case 3% over its measured size and never past its cap", () => {
    const kib = (value) => Math.round(value * 1024);
    assert.equal(ceilingOf(kib(60)), 61.8);
    assert.equal(ceilingOf(20), 0.2);
    assert.equal(ceilingOf(kib(79), 80), 80);
    // A size past the cap is written as it is, for the cap's own test to fail.
    assert.equal(ceilingOf(kib(82), 80), 82);
  });

  it("rewrites the measured cases, keeps the others and drops a removed one", () => {
    const file = join(dir, "ceilings.json");
    const one = { initial: 1, total: 1 };
    const two = { initial: 2, total: 3 };
    writeFileSync(file, JSON.stringify({ gone: one, kept: one, moved: one }));
    writeCeilings(new Map([["moved", two]]), ["moved", "kept", "new"], file);
    const written = JSON.parse(readFileSync(file, "utf8"));
    assert.deepEqual(written, { moved: two, kept: one });
    assert.equal(withCeilings([{ id: "moved" }], written)[0].totalKB, 3);
  });

  it("refuses a fixture with a missing or inverted ceiling", () => {
    assert.throws(
      () => fixtureCeilings({ name: "x", initialKB: 10 }),
      /total ceiling/
    );
    assert.throws(
      () => fixtureCeilings({ name: "x", initialKB: 10, totalKB: 9 }),
      /total ceiling/
    );
  });

  it("holds the lazy PDF case to a total above its initial ceiling", () => {
    const pdf = FIXTURES.find((f) => f.id === "core-engine-plus-lazy-pdf");
    assert.ok(pdf);
    assert.ok(pdf.totalKB > pdf.initialKB);
    assert.match(pdf.code, /import\("ALSO"\)/);
  });
});
