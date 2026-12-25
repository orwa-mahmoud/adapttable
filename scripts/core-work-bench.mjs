/**
 * Compare compiled Core entry points with matched outputs and alternating runs.
 *
 * node --expose-gc scripts/core-work-bench.mjs --reference CORE_DIST [--only CASE]
 */
import assert from "node:assert/strict";
import { cpus, platform, release } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    reference: { type: "string" },
    candidate: {
      type: "string",
      default: fileURLToPath(
        new URL("../packages/shared/core/dist", import.meta.url)
      ),
    },
    only: { type: "string", multiple: true },
    trials: { type: "string", default: "15" },
  },
});
assert(values.reference, "--reference needs the compiled Core directory");
const TRIALS = Number(values.trials);
assert(
  Number.isSafeInteger(TRIALS) && TRIALS > 0,
  "--trials needs a positive integer"
);
const COUNT = 50_000;
const TEAMS = 500;
const WINDOW_HEIGHT = 40;
const WORDS = ["Élodie", "Łódź", "東京", "مريم", 'O"Connor', "=A1+1"];
const DATE = new Date("2026-01-02T04:05:00.000Z");
const ROWS = Array.from({ length: COUNT }, (_, index) => ({
  id: String(index),
  name: WORDS[index % WORDS.length],
  date: DATE,
  work: {
    team: `Team ${index % TEAMS}`,
    score: index % 19 === 0 ? null : (index * 11) % 251,
    local: WORDS[Math.floor(index / 11) % WORDS.length],
  },
}));
const COLUMNS = [
  { key: "name", header: "Person" },
  { key: "date", header: "Updated" },
  { key: "work.team", header: "Team" },
  {
    key: "work.score",
    header: "Score",
    sortable: true,
    i18n: { "fr-CA": "work.local" },
  },
];
const rowKey = (row) => row.id;
const CHECKLIST = {
  key: "work.team",
  type: "checklist",
  selection: "multiple",
  options: [
    ...Array.from({ length: TEAMS }, (_, index) => ({
      value: `Team ${index}`,
      label: WORDS[index % WORDS.length] + " " + index,
    })),
    { value: "Team 1", label: "Duplicate entry" },
  ],
};
const QUERY = {
  page: 17,
  limit: 50,
  search: "Łódź",
  cursor: "â-j8",
  filters: { departments: ["東京", "Data"], budget: { min: 7.5, max: 60.25 } },
  sort: [
    { key: "work.score", dir: "asc" },
    { key: "name", dir: "desc" },
  ],
  facets: ["work.team", "work.level"],
};
const VIRTUALIZER = {
  options: { scrollMargin: 7 },
  getTotalSize: () => COUNT * WINDOW_HEIGHT,
};
const ITEMS = Array.from({ length: 60 }, (_, offset) => {
  const index = 200 + offset;
  return {
    index,
    key: index,
    start: index * WINDOW_HEIGHT,
    end: (index + 1) * WINDOW_HEIGHT,
    size: WINDOW_HEIGHT,
    lane: 0,
  };
});
const SEARCH_ROWS = ROWS.slice(0, 7500);
const SMALL_CHECKLIST = {
  ...CHECKLIST,
  options: CHECKLIST.options.slice(0, 16),
};
const SMALL_CHECKLIST_ROWS = ROWS.slice(0, 100);
const EXPORT_EDGE_TEXT = [
  '"東京"&<ع>',
  "\tline\nbreak\r",
  "bad\u000Btext",
  "𝄞",
  "+1+1",
  "=1+1",
];
const EXPORT_COLUMNS = COLUMNS.map((column) => ({
  ...column,
  accessor: (row) =>
    column.key.split(".").reduce((value, part) => value[part], row),
}));
const EXPORT = {
  rows: ROWS.slice(0, 4500).map((row, index) =>
    index < EXPORT_EDGE_TEXT.length
      ? { ...row, name: EXPORT_EDGE_TEXT[index] }
      : row
  ),
  columns: EXPORT_COLUMNS,
};
const EXPORT_WIDTHS = {
  ...EXPORT,
  columns: EXPORT.columns.map((column) => ({ ...column, width: 168 })),
};
const BODY_ROWS = ROWS.slice(0, 1000);
const LONG_NOTE = WORDS.join(" ").repeat(16);
const LONG_NOTES = {
  rows: BODY_ROWS.map((row) => ({ ...row, name: LONG_NOTE })),
  columns: EXPORT_COLUMNS,
};

async function loadCore(dir) {
  const read = (file) => import(pathToFileURL(resolve(dir, `${file}.js`)).href);
  const [root, binding, engine, csv, pdf, pivot, xlsx] = await Promise.all(
    ["index", "binding", "engine", "export", "pdf", "pivot", "xlsx"].map(read)
  );
  return { root, binding, engine, csv, pdf, pivot, xlsx };
}

function sort(engine, { localized = false, multi = false } = {}) {
  const table = engine.createBasicTableEngine({
    data: ROWS,
    columns: COLUMNS,
    rowKey,
    defaults: { sortLevels: [{ key: "work.score", dir: "desc" }], limit: 50 },
    ...(localized && { locale: "fr-CA" }),
  });
  if (multi) {
    table.configure({
      sortLevels: [
        { key: "work.score", dir: "desc" },
        { key: "name", dir: "asc" },
      ],
    });
  }
  const result = table.rows("full");
  table.dispose();
  return result;
}

function filteredPage({ createTableEngine }) {
  const table = createTableEngine({
    data: ROWS,
    columns: COLUMNS,
    rowKey,
    filterFn: (row, filters) =>
      filters.departments.includes(row.work.team) &&
      row.work.score !== null &&
      row.work.score >= filters.minScore,
    defaults: {
      search: "Łódź",
      sortLevels: [{ key: "work.score", dir: "desc" }],
      page: 2,
      limit: 4,
      extra: {
        departments: ["Team 13", "Team 1", "Team 3", "Team 23"],
        minScore: 7,
      },
    },
  });
  const { page, total, extra } = table.snapshot();
  assert(page === 2 && total > 4, "Expected an active second results page");
  const result = { page, total, extra, rows: table.rows("page") };
  table.dispose();
  return result;
}

function windowCases(binding) {
  return Array.from({ length: 350 }, (_, round) =>
    binding.materializeWindowRows(
      ROWS,
      rowKey,
      true,
      round % 2 ? ITEMS : ITEMS.slice(2)
    )
  );
}

function groupWindows(binding) {
  return Array.from({ length: 350 }, () =>
    binding.keyedWindow({
      enabled: true,
      count: COUNT,
      virtualizer: VIRTUALIZER,
      estimateSize: WINDOW_HEIGHT,
      items: ITEMS,
    })
  );
}

function selection(binding) {
  return Array.from({ length: 350 }, (_, index) =>
    binding.selectionStatParts(
      {
        cells: 18,
        numeric: 11,
        sum: 18e4 + index,
        average: 1701.04,
        min: -18.25,
        max: 11005,
      },
      undefined,
      "fr-CA"
    )
  );
}

const FACET_DEFS = ["name", "work.team", "work.local", "work.score"].map(
  (key) => ({ key, type: "checklist" })
);
const facetKeep = (row, extra) =>
  !extra["work.team"]?.length || extra["work.team"].includes(row.work.team);

const WIDE = () =>
  Array.from({ length: 40 }, (_, index) => ({
    key: `field${index}`,
    accessor: (row) => row.work.team,
    sortValue: (row) => row.work.score,
    exportValue: (row) => row.name,
  }));
const frontendUpdates = ({ binding, engine }, columnsOf) => {
  const source = binding.createFrontendSourceWith(engine.createTableEngine);
  const pages = Array.from({ length: 60 }, (_, index) => {
    const frame = source.update(
      { data: BODY_ROWS, columns: columnsOf(), paginationMode: "paged" },
      {
        page: (index % 20) + 1,
        limit: 50,
        search: "",
        sortLevels: [],
        groupBy: [],
        extra: {},
      }
    );
    source.commit();
    return frame.rows.map(rowKey);
  });
  return pages;
};

const PIVOT = {
  rows: ["work.team", "name"],
  columns: ["work.local"],
  measures: [
    { key: "work.score", agg: "sum" },
    { key: "work.score", agg: "avg" },
  ],
};

const CASES = {
  "sort-nested": ({ engine }) => sort(engine),
  "sort-localized": ({ engine }) => sort(engine, { localized: true }),
  "sort-multi": ({ engine }) => sort(engine, { multi: true }),
  checklist: ({ binding }) =>
    binding.collectChecklistValues(CHECKLIST, ROWS, ["Missing", "Team 10"]),
  "checklist-small": ({ binding }) =>
    binding.collectChecklistValues(SMALL_CHECKLIST, SMALL_CHECKLIST_ROWS),
  "checklist-sparse": ({ binding }) =>
    Array.from({ length: 350 }, (_, round) =>
      binding.collectChecklistValues(
        CHECKLIST,
        [],
        round % 2 === 0 ? [] : ["Team 1"]
      )
    ),
  "checklist-unlabeled": ({ binding }) =>
    binding.collectChecklistValues(
      { key: CHECKLIST.key, type: CHECKLIST.type },
      ROWS
    ),
  search: ({ engine }) => SEARCH_ROWS.map(engine.engineSearchText),
  "filtered-page": ({ engine }) => filteredPage(engine),
  "row-window": ({ binding }) => windowCases(binding),
  "group-window": ({ binding }) => groupWindows(binding),
  body: ({ binding }) =>
    binding.chromeRenderModel({
      rows: BODY_ROWS,
      table: { columns: COLUMNS, selection: null, labels: {} },
      getRowId: rowKey,
    }),
  "query-keys": ({ root }) =>
    Array.from({ length: 2000 }, () => root.tableQueryKey(QUERY)),
  "selection-format": ({ binding }) => selection(binding),
  csv: ({ csv }) => csv.rowsToCsv(EXPORT.rows, EXPORT.columns),
  print: ({ csv, pdf }) =>
    pdf.buildPrintDocument(csv.buildExportTable(EXPORT.rows, EXPORT.columns), {
      lang: "ar",
      direction: "rtl",
    }),
  pdf: ({ pdf }) => pdf.buildTablePdf(EXPORT),
  "pdf-long-text": ({ pdf }) => pdf.buildTablePdf(LONG_NOTES),
  xlsx: ({ xlsx }) => xlsx.buildTableXlsx(EXPORT),
  "xlsx-explicit-widths": ({ xlsx }) => xlsx.buildTableXlsx(EXPORT_WIDTHS),
  facets: ({ root }) =>
    [{}, { "work.team": ["Team 1", "Team 10"] }].map((extra) =>
      root.computeFilterFacets(FACET_DEFS, ROWS, extra, facetKeep)
    ),
  "facets-page-turn": ({ binding }) => {
    const table = binding.createTableData();
    table.plan({
      engine: binding.FILTER_ENGINE_IMPL,
      data: ROWS,
      columns: COLUMNS,
      declaredFilters: FACET_DEFS,
    });
    const extra = {};
    const facets = Array.from({ length: 10 }, (_, page) => {
      const resolved = {
        rows: ROWS.slice(page * 50, (page + 1) * 50),
        allSearchedRows: ROWS,
        total: COUNT,
        page: page + 1,
        limit: 50,
        search: "",
        extra,
      };
      return table.finish({ resolved, frontend: resolved }).facets;
    });
    table.dispose();
    return facets;
  },
  "frontend-update": (core) => {
    const columns = WIDE();
    return frontendUpdates(core, () => columns);
  },
  "frontend-update-rebuilt-columns": (core) => frontendUpdates(core, WIDE),
  "pinned-body": ({ binding }) =>
    Array.from({ length: 20 }, () =>
      binding.desktopBodySlots({
        pinnedTopRows: ROWS.slice(-10),
        pinnedBottomRows: ROWS.slice(-20, -10),
        pinnedSummaryTop: [],
        pinnedSummaryBottom: [],
        extraFill: () => undefined,
        insertExtraRows: binding.insertExtraRows,
        insertExtrasBeforeRows: binding.insertExtrasBeforeRows,
        paddingTop: 0,
        paddingBottom: 0,
        entries: [],
        getRowId: rowKey,
        columnSpan: 4,
        rows: ROWS,
        wiring: (args) => args.sourceIndex,
      })
    ),
  "window-source-index": ({ binding }) =>
    [0, COUNT / 2, COUNT - 60].map((start) =>
      binding.withSourceIndices(
        {
          enabled: true,
          rows: ROWS.slice(start, start + 60).map((row, index) => ({
            row,
            index,
            key: row.id,
          })),
          paddingTop: 0,
          paddingBottom: 0,
        },
        [...ROWS],
        rowKey
      )
    ),
  pivot: ({ pivot }) => pivot.pivot(ROWS, PIVOT),
  "pivot-collapsed": ({ pivot }) =>
    pivot.pivot(ROWS, PIVOT, {
      collapsed: new Set(
        Array.from({ length: TEAMS }, (_, index) => `Team ${index}`)
      ),
    }),
  "covered-cells": ({ csv }) =>
    csv.buildExportTable(EXPORT.rows, EXPORT.columns, {
      getCellSpan: ({ columnIndex, rowIndex }) =>
        columnIndex === 0 && rowIndex % 4 === 0 ? { rowSpan: 4 } : undefined,
    }),
  "span-signature": ({ binding }) => {
    const { cellsByRow } = binding.chromeRenderModel({
      rows: BODY_ROWS,
      table: { columns: COLUMNS, selection: null, labels: {} },
      getRowId: rowKey,
    });
    return BODY_ROWS.map((row) =>
      binding.rowSpanSignature(cellsByRow.get(row.id))
    );
  },
  "span-signature-custom": ({ binding }) => {
    const cells = binding.buildBodyCells({
      rows: BODY_ROWS,
      columns: COLUMNS,
      getRowId: rowKey,
      getCellSpan: ({ columnIndex }) =>
        columnIndex === 0 ? { colSpan: 2 } : undefined,
    });
    return BODY_ROWS.map((row) => binding.rowSpanSignature(cells.get(row.id)));
  },
};

function timed(run) {
  const cpuStart = process.cpuUsage();
  const start = performance.now();
  const result = run();
  const ms = performance.now() - start;
  const cpu = process.cpuUsage(cpuStart);
  return { result, ms, cpuMs: (cpu.user + cpu.system) / 1000 };
}

function outputBytes(value) {
  if (typeof value === "string") return Buffer.byteLength(value);
  if (ArrayBuffer.isView(value)) return value.byteLength;
  return null;
}

function medianAndP95(samples) {
  const values = samples.toSorted((a, b) => a - b);
  return {
    median: values[Math.ceil(values.length / 2) - 1],
    p95: values[Math.ceil(values.length * 0.95) - 1],
  };
}

function retainedHeapBytes(run) {
  if (!globalThis.gc) return null;
  globalThis.gc();
  const before = process.memoryUsage().heapUsed;
  const result = run();
  globalThis.gc();
  const retained = process.memoryUsage().heapUsed - before;
  assert(result !== undefined, "Expected a benchmark output");
  return Math.max(0, retained);
}

function compare(name, callback, builds) {
  const arms = builds.map((core) => () => callback(core));
  const [reference, candidate] = arms.map((run) => run());
  assert.deepEqual(
    candidate,
    reference,
    `Reference and candidate differ in ${name}`
  );
  const samples = arms.map(() => []);
  for (let round = 0; round < TRIALS; round += 1) {
    for (let position = 0; position < arms.length; position += 1) {
      const index = (round + position) % arms.length;
      const { ms, cpuMs } = timed(arms[index]);
      samples[index].push({ ms, cpuMs });
    }
  }
  const metrics = samples.map((rows, index) => ({
    wallMs: medianAndP95(rows.map((row) => row.ms)),
    cpuMs: medianAndP95(rows.map((row) => row.cpuMs)),
    retainedHeapBytes: retainedHeapBytes(arms[index]),
  }));
  return {
    name,
    bytes: outputBytes(candidate),
    reference: metrics[0],
    candidate: metrics[1],
  };
}

const chosen = values.only ?? Object.keys(CASES);
const builds = await Promise.all(
  [values.reference, values.candidate].map(loadCore)
);
const results = chosen.map((name) => {
  const run = CASES[name];
  assert(typeof run === "function", `Unknown Core case "${name}"`);
  return compare(name, run, builds);
});
console.log(
  JSON.stringify(
    {
      environment: {
        node: process.version,
        platform: platform(),
        release: release(),
        cpu: cpus()[0]?.model,
        trials: TRIALS,
      },
      fixtures: {
        rows: COUNT,
        searchRows: SEARCH_ROWS.length,
        exportRows: EXPORT.rows.length,
        bodyRows: BODY_ROWS.length,
      },
      maxRssKiB: process.resourceUsage().maxRSS,
      results,
    },
    null,
    2
  )
);
