/**
 * Packed consumer paths the bundle budget measures.
 *
 * Every fixture is a real import graph: a simple core table, each adapter
 * root, each feature beside a representative table, the junior preset,
 * representative combinations, and the all-feature ceiling. Negative markers
 * travel with the fixture so regenerating a size cannot launder a leak.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { angularConsumerFixtures } from "./angular-consumer-fixtures.mjs";
import { kitDir, KITS, packageNameAt } from "./kits.mjs";
import { folderOf, workspacePackages } from "./packed-consumers.mjs";
import { vueConsumerFixtures } from "./vue-consumer-fixtures.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const classification = JSON.parse(
  readFileSync(join(ROOT, "scripts/feature-classification.json"), "utf8")
);

/** Hard acceptance for a plain adapter `DataTable`. */
/** Plain adapter `DataTable`, gzip. Ratcheted from 81 KiB on 2026-11-06. */
export const PLAIN_ADAPTER_CEILING_KB = 80;

/**
 * One language's table strings, which a kit that follows its UI library's
 * locale loads on demand. The largest half gzips to 4.2 KiB, so a plain
 * table's total may exceed its initial ceiling by this much. The assistant's
 * strings are a second file that only a table with the assistant loads.
 */
export const LAZY_LOCALE_PRESET_KB = 5;

/**
 * Item-1 packed adapter roots, the baseline the 35% reduction is judged
 * against. These are the committed per-kit figures from the classification
 * seam measurement, which is the item-1 / pre-split graph.
 */
export const ITEM1_ADAPTER_BASELINE_KB =
  classification.seamMeasurement.packedBefore;

/**
 * Every React kit the registry holds outside the private role, keyed by its
 * npm name: `@adapttable/mui` → `mui`. A kit added to `scripts/kits.mjs` is
 * measured without editing this file.
 */
export function reactAdapters(kits = KITS, root = ROOT) {
  return kits
    .filter((kit) => kit.framework === "react" && kit.role !== "private")
    .map((kit) => ({
      kit: packageNameAt(kitDir(kit, root)).replace(/^@adapttable\//, ""),
      pkg: kit.name,
    }));
}

export const ADAPTERS = reactAdapters();

/**
 * Strings that must not appear in a plain adapter root. Hook names that still
 * live in JSDoc on the lean path are not markers.
 */
export const ADAPTER_ABSENT = [
  "ROW_DND_MIME",
  "useVirtualizer",
  // The windowed card list, part of the on-demand window.
  "planCardLines",
  "GRID_CELL_ATTR",
  "buildExportTable",
  "useFilterTreeChips",
  "matchKeySet",
  "cellNavigationInput",
  "useRowPinningUrlState",
  "useTableEditHistory",
  "beginCellEdit",
  "asBatchGesture",
  "FilterTreeBuilder",
  "SavedViewsMenu",
  "DensityButton",
  "header-rename-form",
  // A development warning: the production build packs none of their text.
  "no data tier provided",
  // A table over `data` carries no server tier.
  "useServerData",
  "createLazyServerSource",
  "serverQuery",
];

/** Unique identifier that proves a feature entry actually entered the graph. */
export const FEATURE_MARKERS = {
  "row-reorder": "ROW_DND_MIME",
  virtualize: "useVirtualizer",
  "cell-navigation": "GRID_CELL_ATTR",
  export: "buildExportTable",
  filters: "useFilterTreeChips",
  "find-in-table": "matchKeySet",
  "row-pinning": "useRowPinningUrlState",
  editing: "useTableEditHistory",
  "grouping-panel": "grouping-drop-zone",
  "row-detail": "useRowExpansion",
  "context-menu": "useTableContextMenu",
  "command-palette": "useCommandPalette",
  density: "DensityButton",
  "saved-views": "SavedViewsMenu",
  "column-menu": "header-rename-form",
  grouping: "groupedEntriesForStrategy",
};

/** Deltas and combinations are measured on the kit that already owns the preset fixtures. */
export const DELTA_KIT = "mui";

function uniqueFeatureSubpaths() {
  const seen = new Map();
  for (const feature of Object.values(classification.features)) {
    if (!seen.has(feature.subpath)) seen.set(feature.subpath, feature.subpath);
  }
  return [...seen.values()];
}

/**
 * Engines that must not ride along with an unrelated feature. Companion
 * markers (export writer next to selection-stats, filter builder next to
 * filters) stay off this list — they belong to that feature's own graph.
 */
const UNRELATED_ENGINE = {
  "row-reorder": "ROW_DND_MIME",
  virtualize: "useVirtualizer",
  "grouping-panel": "grouping-drop-zone",
};

function absentExcept(markers, alsoKeep = []) {
  const own = new Set([...markers, ...alsoKeep]);
  return Object.entries(UNRELATED_ENGINE)
    .filter(([, marker]) => !own.has(marker))
    .map(([, marker]) => marker);
}

/**
 * Packed measurements of 2026-12-23 with ~15% headroom: `tableAgent()` 35.6
 * KiB initial and 36.7 KiB total, the native table with its assistant panel
 * 85.1 KiB, and Chakra's with one language of each half 88.7 KiB initial
 * and 95.6 KiB total.
 */
const AGENT_CEILINGS = {
  agent: { initialKB: 41, totalKB: 43 },
  assistant: { initialKB: 98, totalKB: 98 },
  localizedAssistant: { initialKB: 102, totalKB: 110 },
};

function adapterOf(kit) {
  return ADAPTERS.find((adapter) => adapter.kit === kit);
}

/**
 * Core engines a consumer of one named primitive must not download: the
 * table engine, pivot, formula, the export writers and the filter-tree codec.
 */
/** Engines on core's main entry. */
const ROOT_CORE_ENGINES = ["createBasicTableEngine", "parseFilterTree"];

/** Engines only their own entries serve (`/pivot`, `/formula`). */
const SPECIALTY_CORE_ENGINES = ["columnTreeOf", "parseFormula"];

// The Excel writer is reachable from the main entry only lazily, through
// `deferredXlsxWriter`, so it is absent from a small graph but not from the
// whole surface.
const UNRELATED_CORE_ENGINES = [
  ...ROOT_CORE_ENGINES,
  ...SPECIALTY_CORE_ENGINES,
  "createTableEngine",
  "xlsxWriter",
];

/**
 * Packed measurements of 2026-11-05 with ~15% headroom: `applyRowPatches`
 * 0.59 KiB, `columnAriaSort` 0.39 KiB, the engine with a lazy XLSX writer
 * 9.87 KiB initial and 13.44 KiB total, MUI grouping + aggregation 80.27 KiB.
 */
const PRIMITIVE_CEILINGS = { applyRowPatches: 2, columnAriaSort: 1 };
const XLSX_LAZY_CEILINGS = { initialKB: 12, totalKB: 16 };
const GROUPING_AGGREGATION_CEILING_KB = 93;

/**
 * Ceilings, in KiB of gzip. `initialKB` holds what loading the entries costs:
 * these React and core fixtures held exactly that scope before every emitted
 * file was counted. `totalKB` adds everything behind a dynamic import. On
 * 2026-11-05 every one of them except the lazy PDF case emitted a single file,
 * so its total ceiling is its initial ceiling.
 */
const CORE_FIXTURES = [
  {
    name: "core · simple table",
    kind: "core",
    pkg: "core",
    entryFile: "engine.js",
    initialKB: 20,
    totalKB: 20,
    code: `export { createTableEngine } from "PKG";`,
    present: ["createTableEngine"],
    absent: [
      "toCsv",
      "Blob",
      "download",
      "virtual",
      "useRowPatchStream",
      "grouping-drop-zone",
      "createCellEditSession",
      "createEditValidationStore",
      "createEditHistory",
    ],
  },
  {
    // The same table with its view state in memory: no URL code at all.
    name: "react · local table",
    kind: "react",
    pkg: "react",
    // 17.4 KiB on 2026-11-17, against 19.7 KiB for the URL-synced table.
    initialKB: 20,
    totalKB: 20,
    code: `export { useLocalFrontendData, useDataTable } from "PKG";`,
    present: [
      "useDataTable",
      "useLocalFrontendData",
      "createLocalTableViewStore",
    ],
    absent: [
      "defaultLabels",
      "createTableViewStore",
      "parseTableUrlState",
      "updateTableUrlState",
      "createHistoryAdapter",
    ],
  },
  {
    name: "core · basic table",
    kind: "core",
    pkg: "core",
    // 6.016 KiB on 2026-11-25 after the rekey log. The ceiling is that
    // measurement plus the 15% headroom.
    initialKB: 7,
    totalKB: 7,
    code: `export { createBasicTableEngine } from "PKG";`,
    present: ["createBasicTableEngine"],
    absent: [
      "groupedEntriesForStrategy",
      "createFullRowModel",
      "toCsv",
      "Blob",
      "download",
      "virtual",
      "useRowPatchStream",
      "grouping-drop-zone",
      "createCellEditSession",
      "createEditValidationStore",
      "createEditHistory",
    ],
  },
  {
    name: "core · base navigation",
    kind: "core",
    pkg: "core",
    entryFile: "binding.js",
    // 7.40 KiB gzip on 2026-11-06. Held at 9 KiB. Range, clipboard, fill
    // and history stay out of this graph.
    initialKB: 9,
    totalKB: 9,
    code: `export { createGridNavigation } from "PKG";`,
    present: ["createGridNavigation"],
    absent: [
      "extendCellRange",
      "writeClipboardText",
      "fillRangeEdits",
      "pasteRangeEdits",
      "asGesture",
      "createEditHistory",
    ],
  },
  {
    name: "core · engine + lazy pdf",
    kind: "core",
    pkg: "core",
    entryFile: "engine.js",
    alsoEntryFile: "pdf.js",
    // The engine's own initial ceiling. The writer arrives through a dynamic
    // import: 20.8 KiB total on 2026-11-05, held with ~15% headroom.
    initialKB: 20,
    totalKB: 24,
    code: `export { createTableEngine } from "PKG";\nexport const loadPdf = () => import("ALSO");`,
    present: ["createTableEngine", "pdfWriter"],
  },
  {
    name: "core · engine + lazy xlsx",
    kind: "core",
    pkg: "core",
    entryFile: "engine.js",
    alsoEntryFile: "xlsx.js",
    initialKB: XLSX_LAZY_CEILINGS.initialKB,
    totalKB: XLSX_LAZY_CEILINGS.totalKB,
    code: `export { createTableEngine } from "PKG";\nexport const loadXlsx = () => import("ALSO");`,
    present: ["createTableEngine", "xlsxWriter"],
  },
  {
    name: "core · type only",
    kind: "core",
    pkg: "core",
    typeOnly: true,
    // A type import erases: whatever the bundler emits for an empty module.
    initialKB: 0.1,
    totalKB: 0.1,
    code: `export type { TableSource } from "PKG";`,
  },
  {
    name: "core · one primitive",
    kind: "core",
    pkg: "core",
    initialKB: PRIMITIVE_CEILINGS.applyRowPatches,
    totalKB: PRIMITIVE_CEILINGS.applyRowPatches,
    code: `export { applyRowPatches } from "PKG";`,
    present: ["applyRowPatches"],
    absent: UNRELATED_CORE_ENGINES,
  },
  {
    name: "core · binding helper",
    kind: "core",
    pkg: "core",
    entryFile: "binding.js",
    initialKB: PRIMITIVE_CEILINGS.columnAriaSort,
    totalKB: PRIMITIVE_CEILINGS.columnAriaSort,
    code: `export { columnAriaSort } from "PKG";`,
    present: ["columnAriaSort"],
    absent: UNRELATED_CORE_ENGINES,
  },
  {
    name: "core · every export",
    kind: "core",
    pkg: "core",
    // Every value on core's main entry at once: the basic engine, sources,
    // columns, sorting, filtering, paging and the table store. Binding
    // machinery, export, label resolution, aggregation and the grouping
    // engines live on their own entries. A table bundles only the names it
    // imports, so this row tracks the surface, not a table's cost. Packed
    // 2026-12-22: 21.8 KiB.
    initialKB: 28,
    totalKB: 28,
    code: `export * from "PKG";`,
    // The engines a named primitive must not carry are real identifiers of
    // the full graph, so their absence there is a finding, not a typo.
    present: [...ROOT_CORE_ENGINES],
    absent: [
      ...SPECIALTY_CORE_ENGINES,
      "buildExportTable",
      "createTableEngine",
      "resolveLabels",
      "useRowPatchStream",
      "grouping-drop-zone",
    ],
  },
  {
    name: "core · pivot",
    kind: "core",
    pkg: "core",
    entryFile: "pivot.js",
    initialKB: 5,
    totalKB: 5,
    code: `export { pivot } from "PKG";`,
    present: ["columnTreeOf"],
  },
  {
    name: "core · formula",
    kind: "core",
    pkg: "core",
    entryFile: "formula.js",
    initialKB: 6,
    totalKB: 6,
    code: `export { buildFormulaColumns } from "PKG";`,
    present: ["parseFormula"],
  },
  {
    name: "core · stream",
    kind: "core",
    pkg: "core",
    entryFile: "stream.js",
    initialKB: 5,
    totalKB: 5,
    code: `export { openRowPatchStream, parseRowPatchFrame } from "PKG";`,
    absent: ["useState", "useRowPatchStream"],
    node: [
      `import { parseRowPatchFrame } from "PKG";`,
      `const [patch] = parseRowPatchFrame('{"type":"remove","id":7}');`,
      `if (patch?.type !== "remove" || patch.id !== "7") throw new Error("frame not parsed");`,
    ].join("\n"),
  },
  {
    name: "core · query",
    kind: "core",
    pkg: "core",
    entryFile: "query.js",
    initialKB: 1,
    totalKB: 1,
    code: `export { parseFilterTree, deserializePivot, deserializeFormulaColumns } from "PKG";`,
    absent: [
      "useState",
      "useSyncExternalStore",
      "columnTreeOf",
      "toCsv",
      "parseFormula",
    ],
    node: [
      `import { parseFilterTree, deserializePivot, deserializeFormulaColumns } from "PKG";`,
      `if (parseFilterTree("not a tree") !== undefined) throw new Error("junk tree accepted");`,
      `if (deserializeFormulaColumns(null).length) throw new Error("empty formula param");`,
      `deserializePivot(null);`,
    ].join("\n"),
  },
  {
    name: "core · engine entry",
    kind: "core",
    pkg: "core",
    entryFile: "engine.js",
    // 10.46 KiB gzip on 2026-11-06 for both constructors. The full engine's
    // row model still contains the incremental cache; this door does not
    // export it. Editing, writers and the formula parser stay out.
    initialKB: 12,
    totalKB: 12,
    code: `export { createTableEngine, createBasicTableEngine } from "PKG";`,
    present: ["createTableEngine", "createBasicTableEngine"],
    absent: [
      "createCellEditSession",
      "createEditHistory",
      "xlsxWriter",
      "pdfWriter",
      "parseFormula",
      "openRowPatchStream",
    ],
  },
  {
    name: "core · grouping entry",
    kind: "core",
    pkg: "core",
    entryFile: "grouping.js",
    // 1.71 KiB gzip on 2026-11-06. The incremental cache stays out.
    initialKB: 2,
    totalKB: 2,
    code: `export { buildGroupedFlatModel } from "PKG";`,
    present: ["buildGroupedFlatModel"],
    absent: [
      "createTableEngine",
      "createCellEditSession",
      "xlsxWriter",
      "parseFormula",
      "createIncrementalView",
    ],
  },
  {
    name: "core · editing entry",
    kind: "core",
    pkg: "core",
    entryFile: "editing.js",
    // 1.72 KiB gzip on 2026-11-06.
    initialKB: 2,
    totalKB: 2,
    code: `export { createCellEditSession, createEditHistory } from "PKG";`,
    present: ["createCellEditSession", "createEditHistory"],
    absent: [
      "createTableEngine",
      "xlsxWriter",
      "pdfWriter",
      "parseFormula",
      "createIncrementalView",
    ],
  },
  {
    name: "core · selection entry",
    kind: "core",
    pkg: "core",
    entryFile: "selection.js",
    // 187 bytes gzip on 2026-11-06.
    initialKB: 1,
    totalKB: 1,
    code: `export { createAllMatchingScope } from "PKG";`,
    present: ["createAllMatchingScope"],
    absent: [
      "createTableEngine",
      "createCellEditSession",
      "xlsxWriter",
      "parseFormula",
      "createIncrementalView",
    ],
  },
  {
    name: "server · parse a query",
    kind: "core",
    pkg: "server",
    // Declared filters, filter-type checks, the typed filter tree and
    // grouping keys all run inside parseTableQuery, so a column-list caller
    // carries them too.
    initialKB: 5,
    totalKB: 5,
    code: `export { parseTableQuery } from "PKG";`,
    absent: ["useState", "columnTreeOf", "toCsv"],
    node: [
      `import { parseTableQuery } from "PKG";`,
      `const query = parseTableQuery("?page=2&limit=10&sort=name", { columns: ["name"] });`,
      `if (query.page !== 2 || query.limit !== 10 || query.rejected.length) throw new Error(JSON.stringify(query));`,
    ].join("\n"),
  },
];

/** What only a URL-synced table carries. */
const URL_STATE_MARKERS = [
  "createTableViewStore",
  "parseTableUrlState",
  "updateTableUrlState",
  "createHistoryAdapter",
];

/**
 * A headless table that renders its header, rows and cells. React stays
 * external and untyped in the scratch consumer, so the markup is built with
 * the element factory the host hands in: React's `createElement`.
 */
const REACT_RENDERED_TABLE = `import { type ColumnDef, HOOK, useDataTable } from "PKG";

interface Person {
  id: string;
  name: string;
  role: string;
}
type CreateElement = (
  type: string,
  props: object | null,
  ...children: unknown[]
) => unknown;

const columns: ColumnDef<Person>[] = [
  { key: "name", sortable: true },
  { key: "role" },
];

export function usePeopleTable(people: readonly Person[], h: CreateElement) {
  const source = HOOK({ data: people, columns });
  const table = useDataTable({ source, columns, rowKey: (row) => row.id });
  const header = (column: (typeof table.columns)[number]) =>
    h(
      "th",
      { key: column.key, ...table.getHeaderCellProps(column) },
      column.sortable
        ? h("button", table.getSortButtonProps(column), column.header)
        : column.header
    );
  const row = (item: Person, index: number) =>
    h(
      "tr",
      { key: table.getRowKey(item), ...table.getRowProps(item, index) },
      ...table.columns.map((column) =>
        h(
          "td",
          { key: column.key, ...table.getCellProps(column) },
          table.getCellContent(column, item, index)
        )
      )
    );
  return h(
    "div",
    null,
    h("input", table.getSearchInputProps()),
    h(
      "table",
      table.getTableProps(),
      h("thead", null, h("tr", table.getHeaderRowProps(), ...table.columns.map(header))),
      h("tbody", null, ...table.rows.map(row))
    )
  );
}`;

const REACT_FIXTURES = [
  {
    name: "react · simple table",
    kind: "react",
    pkg: "react",
    initialKB: 35,
    totalKB: 35,
    code: `export { useFrontendData, useDataTable } from "PKG";`,
    present: ["useDataTable", "useFrontendData", "resolveTableLabels"],
    absent: [
      "defaultLabels",
      "grouping-drop-zone",
      "createCellEditSession",
      "createEditValidationStore",
      "createEditHistory",
    ],
  },
  // An application that renders the table it builds: header buttons, rows
  // and cells, as the headless guide writes it.
  ...[
    ["rendered table", "useFrontendData", "createTableViewStore"],
    [
      "rendered local table",
      "useLocalFrontendData",
      "createLocalTableViewStore",
    ],
  ].map(([name, hook, store]) => ({
    name: `react · ${name}`,
    kind: "react",
    pkg: "react",
    initialKB: 35,
    totalKB: 35,
    typescript: true,
    code: REACT_RENDERED_TABLE.replaceAll("HOOK", hook),
    present: ["useDataTable", hook, store],
    absent: [
      "defaultLabels",
      "grouping-drop-zone",
      "createCellEditSession",
      "createEditValidationStore",
      "createEditHistory",
      ...(store === "createLocalTableViewStore" ? URL_STATE_MARKERS : []),
    ],
  })),
  {
    name: "react · grouping panel",
    kind: "react",
    pkg: "react",
    entryFile: "features.js",
    // The grouping feature carries the full evaluator. Measured 21.04 KiB on
    // 2026-11-24; the ceiling is that figure plus the tool's 15% headroom.
    initialKB: 25,
    totalKB: 25,
    code: `export { groupingPanel } from "PKG";`,
    present: ["groupingPanel"],
  },
  {
    name: "react · pivot rendered",
    kind: "react",
    pkg: "react",
    entryFile: "pivot.js",
    initialKB: 8,
    totalKB: 8,
    code: `export { pivotTableModel } from "PKG";`,
  },
  {
    name: "react · stream hook",
    kind: "react",
    pkg: "react",
    entryFile: "stream.js",
    initialKB: 6,
    totalKB: 6,
    code: `export { useRowPatchStream } from "PKG";`,
    present: ["useRowPatchStream"],
  },
];

/**
 * Plain React tables, 2026-11-24, plus the tool's 15% headroom.
 * `base-ui` would round to 81 KiB, which is past the 80 KiB cap, so it stays
 * on the cap. Total is the same rule on the whole transfer, including a
 * locale preset when the kit loaded one. React plain tables do not ship an
 * on-demand row window, so the total is not raised for one.
 */
const REACT_PLAIN_CEILINGS = {
  mantine: { initialKB: 73, totalKB: 73 },
  mui: { initialKB: 73, totalKB: 73 },
  chakra: { initialKB: 77, totalKB: 82 },
  antd: { initialKB: 77, totalKB: 82 },
  radix: { initialKB: 75, totalKB: 75 },
  "base-ui": { initialKB: 80, totalKB: 81 },
  unstyled: { initialKB: 73, totalKB: 73 },
  shadcn: { initialKB: 78, totalKB: 78 },
};

/** `DataTable` plus `standardFeatures()`, same measurement and headroom. */
const REACT_FULL_CEILINGS = {
  mantine: { initialKB: 145, totalKB: 145 },
  mui: { initialKB: 144, totalKB: 144 },
  chakra: { initialKB: 147, totalKB: 154 },
  antd: { initialKB: 147, totalKB: 154 },
  radix: { initialKB: 146, totalKB: 146 },
  "base-ui": { initialKB: 152, totalKB: 152 },
  unstyled: { initialKB: 145, totalKB: 145 },
  shadcn: { initialKB: 151, totalKB: 151 },
};

function adapterBaseFixtures() {
  return ADAPTERS.map(({ kit, pkg }) => ({
    name: `${kit} · table`,
    kind: "adapter-base",
    kit,
    pkg,
    ...REACT_PLAIN_CEILINGS[kit],
    item1BaselineKB: ITEM1_ADAPTER_BASELINE_KB[kit],
    code: `export { DataTable } from "PKG";`,
    // A kit that loads locales lazily carries every string in its English
    // locale chunk, so only a base table without one can name them absent.
    absent: [
      ...ADAPTER_ABSENT,
      ...(kit === "mui" ? ["defaultLabels"] : []),
      "contextMenuCopyTarget",
      "AGENT_APPROVAL_STATE",
      // A string only its feature's labels carry. Chakra and antd load their
      // library's locale, whose English chunk holds every string.
      ...(kit === "chakra" || kit === "antd"
        ? []
        : ["Cross-boundary row moves"]),
      // High-contrast rules that only cell navigation, find and the editing
      // features carry.
      "data-cell-selected] {",
      "data-cell-match-current] {",
      "data-changed]:not",
    ],
  }));
}

/**
 * A table served by a server source: the plain table plus the server tier
 * (`useServerData`, the request builder, and the engine behind a dynamic
 * import). Packed measurement of 2026-11-22 with ~15% headroom: 64.3 KiB
 * initial, 68.4 KiB total.
 */
function serverTableFixture() {
  const { pkg } = adapterOf("unstyled");
  return {
    name: "unstyled · server table",
    kind: "adapter-server",
    kit: "unstyled",
    pkg,
    initialKB: 74,
    totalKB: 79,
    code: `export { DataTable, useServerData } from "PKG";`,
    present: ["useServerData", "createLazyServerSource", "serverQuery"],
  };
}

function presetFixtures() {
  return ADAPTERS.flatMap(({ kit, pkg }) => [
    {
      name: `${kit} · preset`,
      kind: "preset",
      kit,
      pkg,
      entryFile: "preset.js",
      initialKB: 150,
      totalKB: 150,
      code: `export { standardFeatures } from "PKG";`,
    },
    {
      name: `${kit} · table + preset`,
      kind: "preset",
      kit,
      pkg,
      alsoEntryFile: "preset.js",
      ...REACT_FULL_CEILINGS[kit],
      code: `export { DataTable } from "PKG";\nexport { standardFeatures } from "ALSO";`,
    },
  ]);
}

function featureDeltaFixtures() {
  const { pkg } = adapterOf(DELTA_KIT);
  return uniqueFeatureSubpaths().map((subpath) => {
    const marker = FEATURE_MARKERS[subpath];
    const present = marker ? [marker] : [];
    if (subpath === "editing") {
      present.push(
        "createCellEditSession",
        "createEditValidationStore",
        "createEditHistory"
      );
    }
    if (subpath === "cell-navigation") {
      present.push(
        "extendCellRange",
        "writeClipboardText",
        "fillRangeEdits",
        "pasteRangeEdits",
        "asGesture"
      );
    }
    const namedImport = subpath === "editing";
    return {
      name: `${DELTA_KIT} · + ${subpath}`,
      kind: "feature-delta",
      kit: DELTA_KIT,
      pkg,
      alsoEntryFile: `${subpath}.js`,
      initialKB: 160,
      totalKB: 160,
      code: namedImport
        ? `export { DataTable } from "PKG";\nexport { editing } from "ALSO";`
        : `export { DataTable } from "PKG";\nexport * from "ALSO";`,
      present,
      absent: absentExcept(present),
    };
  });
}

/** The complete filter registry, and the same table built from declared text specs. */
function declaredFilterFixtures() {
  const { pkg } = adapterOf("unstyled");
  return [
    {
      name: "unstyled · + filters",
      kind: "composed-filters",
      kit: "unstyled",
      pkg,
      alsoEntryFile: "filters.js",
      initialKB: 160,
      totalKB: 160,
      code: `export { DataTable } from "PKG";\nexport { filters } from "ALSO";`,
      present: [
        FEATURE_MARKERS.filters,
        "useTextFilterWidget",
        "useRangeFilterWidget",
      ],
      absent: absentExcept([FEATURE_MARKERS.filters]),
    },
    {
      name: "unstyled · + declared text filters",
      kind: "composed-filters",
      kit: "unstyled",
      pkg,
      alsoEntryFile: "filters.js",
      initialKB: 160,
      totalKB: 160,
      code: `export { DataTable } from "PKG";\nexport { filtersDeclared, textFilterWidget } from "ALSO";\nexport { textFilterSpecs } from "@adapttable/react/adapter";`,
      present: [
        FEATURE_MARKERS.filters,
        "useTextFilterWidget",
        "filtersDeclared",
        "textFilterSpecs",
      ],
      absent: [
        ...absentExcept([FEATURE_MARKERS.filters]),
        "useBooleanFilterWidget",
        "useRangeFilterWidget",
      ],
    },
  ];
}

/**
 * Filters composed with only the text widget, on every kit: the fields a
 * table never draws stay out of its bundle.
 */
function composedFiltersFixtures() {
  return ADAPTERS.map(({ kit, pkg }) => ({
    name: `${kit} · + text filters`,
    kind: "composed-filters",
    kit,
    pkg,
    alsoEntryFile: "filters.js",
    initialKB: 160,
    totalKB: 160,
    code: `export { DataTable } from "PKG";\nexport { filtersWith, textFilterWidget } from "ALSO";`,
    present: [FEATURE_MARKERS.filters, "useTextFilterWidget"],
    absent: [
      ...absentExcept([FEATURE_MARKERS.filters]),
      "useBooleanFilterWidget",
      "useRangeFilterWidget",
    ],
  }));
}

function combinationFixtures() {
  const { pkg } = adapterOf(DELTA_KIT);
  return [
    {
      name: `${DELTA_KIT} · live cluster`,
      kind: "combination",
      kit: DELTA_KIT,
      pkg,
      alsoFiles: ["cell-navigation.js", "find-in-table.js", "editing.js"],
      initialKB: 180,
      totalKB: 180,
      code: `export { DataTable } from "PKG";\nexport * from "ALSO0";\nexport * from "ALSO1";\nexport * from "ALSO2";`,
      present: ["GRID_CELL_ATTR", "matchKeySet", "useTableEditHistory"],
      absent: absentExcept([
        "GRID_CELL_ATTR",
        "matchKeySet",
        "useTableEditHistory",
      ]),
    },
    {
      name: `${DELTA_KIT} · filter + group + menu`,
      kind: "combination",
      kit: DELTA_KIT,
      pkg,
      alsoFiles: ["filters.js", "grouping.js", "column-menu.js"],
      initialKB: 180,
      totalKB: 180,
      code: `export { DataTable } from "PKG";\nexport * from "ALSO0";\nexport * from "ALSO1";\nexport * from "ALSO2";`,
      present: [
        "useFilterTreeChips",
        "groupedEntriesForStrategy",
        "header-rename-form",
      ],
      absent: absentExcept(["useFilterTreeChips", "header-rename-form"]),
    },
    {
      name: `${DELTA_KIT} · export + print`,
      kind: "combination",
      kit: DELTA_KIT,
      pkg,
      alsoFiles: ["export.js", "print.js"],
      initialKB: 180,
      totalKB: 180,
      code: `export { DataTable } from "PKG";\nexport * from "ALSO0";\nexport * from "ALSO1";`,
      present: ["buildExportTable"],
      absent: absentExcept(["buildExportTable"]),
    },
    {
      name: `${DELTA_KIT} · grouping + aggregation`,
      kind: "combination",
      kit: DELTA_KIT,
      pkg,
      alsoEntryFile: "grouping.js",
      initialKB: GROUPING_AGGREGATION_CEILING_KB,
      totalKB: GROUPING_AGGREGATION_CEILING_KB,
      code: `export { DataTable } from "PKG";\nexport { grouping } from "ALSO";\nexport { aggregate } from "@adapttable/react";`,
      present: ["groupedEntriesForStrategy", "aggregate"],
      absent: absentExcept(["groupedEntriesForStrategy"]),
    },
  ];
}

/**
 * The table plus every headless factory. Those factories are published from
 * the binding's `/features` entry. A kit does not publish a second barrel.
 */
function featuresBarrelFixture() {
  const { pkg } = adapterOf(DELTA_KIT);
  return {
    name: `${DELTA_KIT} · features barrel`,
    kind: "all-features",
    kit: DELTA_KIT,
    pkg,
    initialKB: 220,
    totalKB: 220,
    code: `export { DataTable } from "PKG";\nexport * from "@adapttable/react/features";`,
  };
}

/**
 * The export ceiling of the kit's native feature entries: the table and a
 * namespace of every feature entry in the catalog, so each entry keeps its
 * whole surface and no two entries' names collide. React and the kit's UI
 * library stay external. It bounds what importing everything costs; it is
 * not a representative application.
 */
function nativeEntriesFixture() {
  const { pkg } = adapterOf(DELTA_KIT);
  const subpaths = uniqueFeatureSubpaths();
  const present = [
    ...new Set(
      subpaths.map((subpath) => FEATURE_MARKERS[subpath]).filter(Boolean)
    ),
  ];
  return {
    name: `${DELTA_KIT} · native feature entries`,
    kind: "all-features",
    kit: DELTA_KIT,
    pkg,
    alsoFiles: subpaths.map((subpath) => `${subpath}.js`),
    initialKB: 210,
    totalKB: 210,
    code: [
      `export { DataTable } from "PKG";`,
      ...subpaths.map(
        (_, index) => `export * as entry${index} from "ALSO${index}";`
      ),
    ].join("\n"),
    present,
  };
}

/**
 * A table an agent can drive, and the kit's assistant panel beside a table.
 * `tableAgent()` brings the neutral session, its commands and the filter
 * catalog; the panel adds the conversation. React stays external.
 */
function agentFixtures() {
  const { pkg } = adapterOf("unstyled");
  return [
    {
      name: "ai-react · table agent",
      kind: "agent",
      pkg: "ai-react",
      initialKB: AGENT_CEILINGS.agent.initialKB,
      totalKB: AGENT_CEILINGS.agent.totalKB,
      code: `export { tableAgent } from "PKG";`,
      present: ["tableAgent"],
      // The agent names operators with the filter strings alone.
      absent: ["defaultLabels"],
    },
    {
      name: "unstyled · + assistant",
      kind: "agent",
      kit: "unstyled",
      pkg,
      alsoEntryFile: "assistant.js",
      initialKB: AGENT_CEILINGS.assistant.initialKB,
      totalKB: AGENT_CEILINGS.assistant.totalKB,
      code: `export { DataTable } from "PKG";\nexport * from "ALSO";`,
    },
    {
      // A kit that follows its library's language: the table's strings and
      // the assistant's are two files, and this table loads one of each.
      name: "chakra · + assistant",
      kind: "agent",
      kit: "chakra",
      pkg: adapterOf("chakra").pkg,
      alsoEntryFile: "assistant.js",
      initialKB: AGENT_CEILINGS.localizedAssistant.initialKB,
      totalKB: AGENT_CEILINGS.localizedAssistant.totalKB,
      code: `export { DataTable } from "PKG";\nexport * from "ALSO";`,
    },
  ];
}

const existingFixtures = [
  ...CORE_FIXTURES,
  ...REACT_FIXTURES,
  ...agentFixtures(),
  ...adapterBaseFixtures(),
  serverTableFixture(),
  ...presetFixtures(),
  ...featureDeltaFixtures(),
  ...composedFiltersFixtures(),
  ...declaredFilterFixtures(),
  ...combinationFixtures(),
  featuresBarrelFixture(),
  nativeEntriesFixture(),
];

/**
 * The stable `--case` ID of a fixture name: `mui · + export` → `mui-plus-export`.
 * Names are already the keys published figures and comparables use.
 */
export function caseId(name) {
  return name
    .toLowerCase()
    .replaceAll("+", " plus ")
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-|-$/g, "");
}

function withCaseIds(fixtures) {
  const seen = new Map();
  return fixtures.map((fixture) => {
    const id = caseId(fixture.name);
    if (seen.has(id)) {
      throw new Error(
        `"${fixture.name}" and "${seen.get(id)}" share the case ID ${id}`
      );
    }
    seen.set(id, fixture.name);
    return { id, ...fixture };
  });
}

export const FIXTURES = withCaseIds([
  ...existingFixtures,
  ...vueConsumerFixtures(
    existingFixtures,
    PLAIN_ADAPTER_CEILING_KB,
    LAZY_LOCALE_PRESET_KB
  ),
  ...angularConsumerFixtures(),
]);

/**
 * A consumer that deliberately imports a live hook into an adapter root.
 * The budget must report the leak; a green result here means the detector died.
 */
export function plantedLeakFixture() {
  return {
    id: "planted-leak",
    name: "planted leak · antd + useTableEditHistory",
    kind: "planted-leak",
    pkg: "adapter-antd",
    code: `export { DataTable } from "PKG";\nexport { useTableEditHistory } from "@adapttable/react/adapter";\nexport { asBatchGesture } from "@adapttable/react";`,
    absent: ["useTableEditHistory", "asBatchGesture"],
  };
}

/**
 * Ceiling that is both the plain-adapter hard cap and 35% under the item-1
 * baseline. A kit that postdates item 1 has no baseline and gets the cap.
 */
export function adapterAcceptanceKB(kit) {
  const baseline = ITEM1_ADAPTER_BASELINE_KB[kit];
  if (baseline === undefined) return PLAIN_ADAPTER_CEILING_KB;
  return Math.min(PLAIN_ADAPTER_CEILING_KB, baseline * 0.65);
}

const SCOPED_IMPORT = /["'](@adapttable\/[^/"']+)/g;

/**
 * The package folders a set of fixtures installs: each one's own package and
 * every `@adapttable/*` package its code names directly.
 */
export function fixtureFolders(fixtures, packages = workspacePackages()) {
  const folders = new Set();
  for (const fixture of fixtures) {
    folders.add(fixture.pkg);
    for (const [, name] of fixture.code.matchAll(SCOPED_IMPORT)) {
      folders.add(folderOf(name, packages));
    }
  }
  return [...folders].sort();
}
