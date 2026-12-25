/**
 * The shell pipeline is the order a table's optional layers run in and what
 * each one hands the next. Every binding mounts the stages its own way, so
 * what has to hold here is the order itself, the runtime view a feature above
 * the table reads, and each overlay laying exactly its fields onto the shell.
 */
import { describe, expect, it, vi } from "vitest";

import {
  ACTIONS_COLUMN_KEY,
  REORDER_COLUMN_KEY,
} from "../columns/columnMenuModel";
import type { ColumnMetadata } from "../contracts/columns";
import { createTableEngine } from "../engine/createTableEngine";
import type { GroupingContribution } from "../features/featureContribution";
import { publishShellOverlay } from "../features/shellOperations";
import type { GroupedFlatEntry } from "../grouping/groupRows";
import type { TableSource } from "../source/TableSource";
import type { TreeEntry } from "../tree/treeRows";
import {
  cellNavigationInput,
  exportPageOnly,
  finishShellBody,
  finishShellLive,
  liveColumnLayout,
  livePinning,
  overlayChromeExtras,
  printToolbarProps,
  readableRowLabel,
  renderedRowsOf,
  type RuntimeChromeInput,
  TableRuntimePublisher,
  tableRuntimeView,
  undoRedoToolbarProps,
  viewControlsToolbarProps,
} from "./shellPipeline";

interface Row {
  id: string;
  name: string;
  score: number;
}

const ROWS: Row[] = [
  { id: "a", name: "Alice", score: 3 },
  { id: "b", name: "Bob", score: 4 },
];

const getRowId = (row: Row) => row.id;

function treeEntry(row: Row): TreeEntry<Row> {
  return {
    row,
    key: row.id,
    level: 0,
    hasChildren: false,
    expanded: false,
    path: [],
    descendantIds: [],
  };
}

const COLUMNS: ColumnMetadata<Row>[] = [
  { key: "name", header: "Name", accessor: (row) => row.name },
  { key: "score", header: { node: true }, mobileLabel: "Score" },
  { key: "id" },
  { key: ACTIONS_COLUMN_KEY },
  { key: REORDER_COLUMN_KEY },
];

function makeSource(overrides: Partial<TableSource<Row>> = {}) {
  return {
    rows: ROWS,
    page: 1,
    limit: 10,
    defaultLimit: 10,
    total: 2,
    search: "",
    sortLevels: [{ key: "name", dir: "asc" }],
    setPage: vi.fn(),
    setLimit: vi.fn(),
    setSearch: vi.fn(),
    setSortLevels: vi.fn(),
    extra: {},
    setExtras: vi.fn(),
    clearExtras: vi.fn(),
    groupBy: ["name"],
    setGroupBy: vi.fn(),
    paginationMode: "paged",
    ...overrides,
  } as unknown as TableSource<Row>;
}

function makeChrome(
  overrides: Partial<RuntimeChromeInput<Row>> = {}
): RuntimeChromeInput<Row> {
  return {
    source: makeSource(),
    getRowId,
    allColumns: COLUMNS,
    columnLayout: {
      visibleColumns: COLUMNS,
      state: { order: [], hidden: [], pinned: {} },
      setHidden: vi.fn(),
      move: vi.fn(),
      setOrder: vi.fn(),
      setPinned: vi.fn(),
    },
    table: { labels: {} },
    ...overrides,
  };
}

describe("renderedRowsOf", () => {
  it("prefers grouped leaves over a tree over the source rows", () => {
    const grouping = {
      entries: [
        { kind: "group", key: "g" },
        { kind: "row", key: "b", row: ROWS[1], index: 0 },
      ] as unknown as GroupedFlatEntry<Row>[],
    };
    const tree = { entries: [treeEntry(ROWS[0]!)] };
    const source = { rows: ROWS };
    expect(renderedRowsOf({ source, grouping, tree })).toEqual([ROWS[1]]);
    expect(renderedRowsOf({ source, tree })).toEqual([ROWS[0]]);
    expect(
      renderedRowsOf({ source, tree: { entries: [{ row: ROWS[0]! }] } })
    ).toEqual([ROWS[0]]);
    expect(renderedRowsOf({ source })).toBe(ROWS);
  });
});

describe("readableRowLabel", () => {
  it("uses a formatted value first", () => {
    const chrome = makeChrome({
      columnLayout: {
        ...makeChrome().columnLayout,
        visibleColumns: [
          { key: "x", formatValue: () => "" },
          { key: "name", formatValue: (row) => `~${row.name}` },
        ],
      },
    });
    expect(readableRowLabel(chrome, ROWS[0]!)).toBe("~Alice");
  });

  it("uses a primitive cell when nothing formats it", () => {
    const layout = makeChrome().columnLayout;
    const label = (column: ColumnMetadata<Row>) =>
      readableRowLabel(
        makeChrome({
          columnLayout: {
            ...layout,
            visibleColumns: [{ key: "obj", accessor: () => ({}) }, column],
          },
        }),
        ROWS[1]!
      );
    expect(label({ key: "s", accessor: (row) => row.name })).toBe("Bob");
    expect(label({ key: "n", accessor: (row) => row.score })).toBe("4");
    expect(label({ key: "b", accessor: () => true })).toBe("true");
  });

  it("falls back to the row id", () => {
    const chrome = makeChrome({
      columnLayout: {
        ...makeChrome().columnLayout,
        visibleColumns: [
          { key: "none" },
          { key: "nil", accessor: () => null },
          { key: "empty", accessor: () => "" },
        ],
      },
    });
    expect(readableRowLabel(chrome, ROWS[0]!)).toBe("a");
  });
});

describe("liveColumnLayout", () => {
  it("is absent unless a layout-owning feature made the setters real", () => {
    expect(liveColumnLayout(makeChrome())).toBeUndefined();
  });

  it("leaves the reserved columns out and follows the order", () => {
    const base = makeChrome().columnLayout;
    const chrome = makeChrome({
      columnLayoutLive: true,
      columnLayout: {
        ...base,
        state: {
          order: ["id", REORDER_COLUMN_KEY, "score", "name"],
          hidden: ["score", ACTIONS_COLUMN_KEY],
          pinned: {},
        },
      },
    });
    const live = liveColumnLayout(chrome);
    expect(live?.keys).toEqual(["id", "score", "name"]);
    expect(live?.hidden).toEqual(["score"]);
    expect(live?.setHidden).toBe(base.setHidden);
    expect(live?.move).toBe(base.move);
    expect(live?.setOrder).toBe(base.setOrder);
  });
});

describe("livePinning", () => {
  it("always offers column pinning and no row pin without the feature", () => {
    const chrome = makeChrome();
    const pinning = livePinning(chrome);
    expect(pinning.columns).toBe(chrome.columnLayout.state.pinned);
    expect(pinning.setColumnPin).toBe(chrome.columnLayout.setPinned);
    expect(pinning.rows).toBeUndefined();
    expect(pinning.setRowPin).toBeUndefined();
  });

  it("pins to an edge and unpins without a layout reset", () => {
    const rowPinning = {
      state: { top: ["a"], bottom: [] },
      pin: vi.fn(),
      unpin: vi.fn(),
    };
    const pinning = livePinning(makeChrome({ rowPinning }));
    expect(pinning.rows).toBe(rowPinning.state);
    pinning.setRowPin?.("b", "bottom");
    expect(rowPinning.pin).toHaveBeenCalledWith("b", "bottom");
    pinning.setRowPin?.("a", undefined);
    expect(rowPinning.unpin).toHaveBeenCalledWith("a");
    expect(rowPinning.pin).toHaveBeenCalledTimes(1);
  });
});

describe("tableRuntimeView", () => {
  it("projects the source query and a lean chrome", () => {
    const chrome = makeChrome();
    const view = tableRuntimeView(chrome, {});
    const source = chrome.source;
    expect(view.rows).toBe(ROWS);
    expect(view.visibleRows).toBe(ROWS);
    expect(view.getRowId).toBe(getRowId);
    expect(view.rowLabel(ROWS[0]!)).toBe("Alice");
    expect(view.sortLevels).toEqual([{ key: "name", dir: "asc" }]);
    expect(view.query).toEqual({
      page: 1,
      limit: 10,
      defaultLimit: 10,
      total: 2,
      search: "",
      sortLevels: [{ key: "name", dir: "asc" }],
      setPage: source.setPage,
      setLimit: source.setLimit,
      setSearch: source.setSearch,
      setSortLevels: source.setSortLevels,
      extra: {},
      setExtras: source.setExtras,
      clearExtras: source.clearExtras,
    });
    expect(view.groupingState?.groupBy).toEqual(["name"]);
    expect(view.groupingState?.aggregateOverrides).toEqual({});
    expect(view.groupingState?.computedAggregateKeys).toBeUndefined();
    expect(view.groupingState?.columns).toBe(COLUMNS);
    expect(view.actions).toBeUndefined();
    expect(view.selection).toBeUndefined();
    expect(view.columnLayout).toBeUndefined();
    expect(view.editing).toBeUndefined();
    expect(view.pinning?.setRowPin).toBeUndefined();
    expect(view.filtering).toBeUndefined();
    expect(view.filterDefs).toBeUndefined();
    expect(view.filterRegistry).toBeUndefined();
  });

  it("projects the host filter catalog and leaves applied extras on the query", () => {
    const defs = [{ key: "name", type: "text" as const }];
    const registry = { types: {} };
    const extra = { name: "Ada" };
    const view = tableRuntimeView(
      makeChrome({
        filterDefs: defs,
        filterRegistry: registry as never,
        source: makeSource({ extra }),
      }),
      {}
    );
    expect(view.filtering?.defs).toBe(defs);
    expect(view.filtering?.registry).toBe(registry);
    expect(view.filterDefs).toBe(defs);
    expect(view.filterRegistry).toBe(registry);
    expect(view.query?.extra).toBe(extra);
    const registryOnly = tableRuntimeView(
      makeChrome({ filterRegistry: registry as never }),
      {}
    );
    expect(registryOnly.filtering?.defs).toBeUndefined();
    expect(registryOnly.filtering?.registry).toBe(registry);
    expect(registryOnly.filterDefs).toBeUndefined();
  });

  it("labels grouping columns by string header, mobile label, then key", () => {
    const label = tableRuntimeView(makeChrome(), {}).groupingState?.columnLabel;
    expect(label?.("name")).toBe("Name");
    expect(label?.("score")).toBe("Score");
    expect(label?.("id")).toBe("id");
    expect(label?.("missing")).toBe("missing");
  });

  it("carries grouping, overrides and computed aggregate keys", () => {
    const grouping = {
      entries: [
        { kind: "group", key: "g", aggregateCells: { score: 7 } },
        { kind: "row", key: "a", row: ROWS[0], index: 0 },
      ] as unknown as GroupedFlatEntry<Row>[],
    };
    const view = tableRuntimeView(
      makeChrome({
        grouping,
        source: makeSource({ groupAggregateOverrides: { score: "sum" } }),
      }),
      {}
    );
    expect(view.grouping).toBe(grouping);
    expect(view.visibleRows).toEqual([ROWS[0]]);
    expect(view.groupingState?.computedAggregateKeys).toEqual(["score"]);
    expect(view.groupingState?.aggregateOverrides).toEqual({ score: "sum" });
  });

  it("projects a feature grouping contribution unless the host published one", () => {
    const feature: GroupingContribution<Row> = {
      entries: [],
      groupBy: ["team"],
    };
    const host: GroupingContribution<Row> = {
      entries: [],
      groupBy: ["name"],
    };
    expect(
      tableRuntimeView(makeChrome({ featureGrouping: feature }), {}).grouping
    ).toBe(feature);
    expect(
      tableRuntimeView(
        makeChrome({ grouping: host, featureGrouping: feature }),
        {}
      ).grouping
    ).toBe(host);
  });

  it("publishes the host's own actions when either list is non-empty", () => {
    const rowAction = { key: "edit", label: "Edit", onClick: vi.fn() };
    const bulkAction = { key: "del", label: "Delete", onClick: vi.fn() };
    const chrome = makeChrome();
    expect(
      tableRuntimeView(chrome, { rowActions: [rowAction] }).actions
    ).toEqual({ row: [rowAction], bulk: [] });
    expect(
      tableRuntimeView(chrome, { bulkActions: [bulkAction] as never }).actions
    ).toEqual({ row: [], bulk: [bulkAction] });
    expect(
      tableRuntimeView(chrome, { rowActions: [], bulkActions: [] }).actions
    ).toBeUndefined();
  });

  it("publishes selection and the live column layout", () => {
    const selection = { selectedIds: new Set(["a"]), replace: vi.fn() };
    const view = tableRuntimeView(
      makeChrome({
        columnLayoutLive: true,
        table: { labels: {}, selection },
      }),
      {}
    );
    expect(view.selection).toEqual(selection);
    expect(view.columnLayout?.keys).toEqual(["name", "score", "id"]);
  });

  it("publishes editing, staging a cell only when batch editing drafts", () => {
    const onCellEdit = vi.fn();
    const plain = tableRuntimeView(makeChrome({ editing: { onCellEdit } }), {});
    expect(plain.editing?.onCellEdit).toBe(onCellEdit);
    expect(plain.editing?.stageCell).toBeUndefined();

    const setDraft = vi.fn();
    const batch = tableRuntimeView(
      makeChrome({ editing: { batch: { setDraft } } }),
      {}
    );
    batch.editing?.stageCell?.(ROWS[0]!, "a", "name", "Ada");
    expect(setDraft).toHaveBeenCalledWith(ROWS[0], "a", "name", "Ada");
  });
});

function stagedView(
  target: TableRuntimePublisher<Row>,
  chrome: Parameters<TableRuntimePublisher<Row>["stage"]>[0],
  actions: Parameters<TableRuntimePublisher<Row>["stage"]>[1]
) {
  target.stage(chrome, actions);
  const view = target.view();
  if (!view) throw new Error("staged render has no view");
  return view;
}

describe("TableRuntimePublisher", () => {
  /** A chrome whose column list counts its reads; only the full view reads it. */
  function countedChrome(rows: Row[]) {
    const chrome = makeChrome({ source: makeSource({ rows }) });
    let reads = 0;
    const columns = chrome.allColumns;
    Object.defineProperty(chrome, "allColumns", {
      get: () => {
        reads += 1;
        return columns;
      },
    });
    return { chrome, reads: () => reads };
  }

  it("builds no view for a render nobody reads", () => {
    const publisher = new TableRuntimePublisher<Row>();
    const counted = countedChrome(ROWS);
    publisher.stage(counted.chrome, {});
    publisher.stage(countedChrome(ROWS).chrome, {});
    expect(counted.reads()).toBe(0);
  });

  it("reads rendered rows without building the view", () => {
    const publisher = new TableRuntimePublisher<Row>();
    const counted = countedChrome(ROWS);
    publisher.stage(counted.chrome, {});
    expect(publisher.visibleRows()).toEqual(ROWS);
    expect(counted.reads()).toBe(0);
    const view = publisher.view();
    expect(counted.reads()).toBeGreaterThan(0);
    expect(publisher.view()).toBe(view);
  });

  it("answers a later read with the render committed after the last one", () => {
    const publisher = new TableRuntimePublisher<Row>();
    publisher.stage(makeChrome({ source: makeSource({ rows: ROWS }) }), {});
    expect(publisher.view()?.rows).toBe(ROWS);
    const next = [{ id: "c", name: "Cleo", score: 5 }];
    publisher.stage(makeChrome({ source: makeSource({ rows: next }) }), {});
    expect(publisher.view()?.rows).toBe(next);
    expect(publisher.visibleRows()).toEqual(next);
  });

  it("has nothing to read before the first render", () => {
    const publisher = new TableRuntimePublisher<Row>();
    expect(publisher.view()).toBeUndefined();
    expect(publisher.visibleRows()).toEqual([]);
  });

  function makeEngine() {
    return createTableEngine<Row>({
      data: ROWS,
      columns: [{ key: "name", header: "Name" }],
      rowKey: getRowId,
      tableId: "people",
    });
  }

  it("publishes no neutral table without an engine", () => {
    const publisher = new TableRuntimePublisher<Row>();
    const view = stagedView(publisher, makeChrome(), {});
    expect(view.neutralTable).toBeUndefined();
    expect(view.rows).toBe(ROWS);
  });

  it("creates the neutral table once and reads the latest view", () => {
    const engine = makeEngine();
    const publisher = new TableRuntimePublisher<Row>();
    const selection = { selectedIds: new Set<string>(), replace: vi.fn() };
    const first = stagedView(
      publisher,
      makeChrome({
        source: makeSource({ tableEngine: engine }),
        table: { labels: {}, selection },
      }),
      {}
    );
    const neutral = first.neutralTable;
    expect(neutral?.tableId).toBe("people");
    expect(neutral?.operations.setSelection).toBe(true);
    expect(neutral?.rows("visible")).toEqual(ROWS);

    // The host turns selection off and a tree reorders the rendered rows.
    const tree = { entries: [treeEntry(ROWS[1]!)] };
    const second = stagedView(
      publisher,
      makeChrome({
        source: makeSource({ tableEngine: engine }),
        tree,
      }),
      {}
    );
    expect(second.tree).toBe(tree);
    expect(second.neutralTable).toBe(neutral);
    expect(neutral?.operations.setSelection).toBe(false);
    expect(neutral?.rows("visible")).toEqual([ROWS[1]]);
  });

  it("drops the neutral table from a render whose source lost its engine", () => {
    const publisher = new TableRuntimePublisher<Row>();
    const withEngine = stagedView(
      publisher,
      makeChrome({ source: makeSource({ tableEngine: makeEngine() }) }),
      {}
    );
    expect(withEngine.neutralTable).toBeDefined();
    expect(
      stagedView(publisher, makeChrome(), {}).neutralTable
    ).toBeUndefined();
  });

  it("follows a replaced engine for every scope and keeps the handle otherwise", () => {
    const people = (rows: Row[], tableId: string) =>
      createTableEngine<Row>({
        data: rows,
        columns: [{ key: "name", header: "Name" }],
        rowKey: getRowId,
        tableId,
      });
    const before = people(ROWS, "people");
    const after = people([{ id: "c", name: "Cleo", score: 5 }], "people-next");
    const publisher = new TableRuntimePublisher<Row>();
    const first = stagedView(
      publisher,
      makeChrome({ source: makeSource({ tableEngine: before }) }),
      {}
    );
    const again = stagedView(
      publisher,
      makeChrome({ source: makeSource({ tableEngine: before }) }),
      {}
    );
    expect(again.neutralTable).toBe(first.neutralTable);

    const swapped = stagedView(
      publisher,
      makeChrome({
        source: makeSource({ tableEngine: after, rows: [] }),
      }),
      {}
    );
    const neutral = swapped.neutralTable;
    expect(neutral).not.toBe(first.neutralTable);
    expect(neutral?.tableId).toBe("people-next");
    expect(neutral?.rows("full").map((row) => row.id)).toEqual(["c"]);
    expect(neutral?.rows("page").map((row) => row.id)).toEqual(["c"]);
    expect(neutral?.columns.map((column) => column.key)).toEqual(["name"]);
    expect(neutral?.rowByKey("c")?.name).toBe("Cleo");

    // A server interval with no engine, then a frontend source again.
    expect(
      stagedView(publisher, makeChrome(), {}).neutralTable
    ).toBeUndefined();
    const back = stagedView(
      publisher,
      makeChrome({ source: makeSource({ tableEngine: before }) }),
      {}
    );
    expect(back.neutralTable?.tableId).toBe("people");
    expect(back.neutralTable?.rows("full")).toEqual(ROWS);
  });

  it("reads a shell overlay published after the view, per chrome", () => {
    const engine = makeEngine();
    const publisher = new TableRuntimePublisher<Row>();
    const chrome = makeChrome({
      source: makeSource({ tableEngine: engine }),
    });
    const view = stagedView(publisher, chrome, {});
    expect(view.neutralTable?.operations.find).toBe(false);
    const find = {
      open: true,
      query: "ada",
      setOpen: vi.fn(),
      setQuery: vi.fn(),
      openBar: vi.fn(),
    };
    publishShellOverlay(chrome, { find });
    expect(view.neutralTable?.operations.find).toBe(true);
    expect(view.find).toBeUndefined();
    const nested = new TableRuntimePublisher<Row>();
    const nestedView = stagedView(
      nested,
      makeChrome({ source: makeSource({ tableEngine: makeEngine() }) }),
      {}
    );
    expect(nestedView.neutralTable?.operations.find).toBe(false);
    expect(view.neutralTable?.operations.find).toBe(true);
  });
});

describe("TableRuntimePublisher channels", () => {
  it("lays channels over the chrome and reads the shell overlay by the chrome", () => {
    const engine = createTableEngine<Row>({
      data: ROWS,
      columns: [{ key: "name", header: "Name" }],
      rowKey: getRowId,
      tableId: "people",
    });
    const publisher = new TableRuntimePublisher<Row>();
    const chrome = makeChrome({
      source: makeSource({ tableEngine: engine }),
    });
    const onCellEdit = vi.fn();
    publisher.stage(chrome, {}, { editing: { onCellEdit } });
    const view = publisher.view();
    expect(view?.editing?.onCellEdit).toBe(onCellEdit);
    publishShellOverlay(chrome, {
      find: {
        open: false,
        query: "",
        setOpen: vi.fn(),
        setQuery: vi.fn(),
        openBar: vi.fn(),
      },
    });
    expect(view?.neutralTable?.operations.find).toBe(true);
  });

  it("restages when a channel changes and keeps the view when none does", () => {
    const publisher = new TableRuntimePublisher<Row>();
    const chrome = makeChrome({ source: makeSource({ rows: ROWS }) });
    const editing = { onCellEdit: vi.fn() };
    publisher.stage(chrome, {}, { editing });
    const first = publisher.view();
    publisher.stage(chrome, {}, { editing });
    expect(publisher.view()).toBe(first);
    publisher.stage(chrome, {}, { editing: { onCellEdit: vi.fn() } });
    expect(publisher.view()).not.toBe(first);
  });
});

describe("cellNavigationInput", () => {
  const columns = ["c0", "c1"];

  it("counts the dataset around the pinned rows and offsets a paged window", () => {
    const top = { id: "t", name: "Top", score: 0 };
    const bottom = { id: "z", name: "Bottom", score: 0 };
    const activate = vi.fn();
    const input = cellNavigationInput<Row, string>({
      source: {
        rows: ROWS,
        total: 40,
        paginationMode: "paged",
        page: 3,
        limit: 10,
      },
      pinnedRows: { top: [top], bottom: [bottom] },
      columns,
      columnsWindowed: true,
      headerCheckbox: true,
      activate,
    });
    expect(input.rowCount).toBe(42);
    expect(input.rows).toEqual([top, ...ROWS, bottom]);
    expect(input.firstRowIndex).toBe(20);
    expect(input.columns).toBe(columns);
    expect(input.columnsWindowed).toBe(true);
    expect(input.headerCheckbox).toBe(true);

    input.onActivate({ row: 21, col: 1 });
    expect(activate).toHaveBeenCalledWith(ROWS[0], "c1");
  });

  it("counts loaded rows past the total and skips cells off the grid", () => {
    const activate = vi.fn();
    const input = cellNavigationInput<Row, string>({
      source: {
        rows: ROWS,
        total: 0,
        paginationMode: "infinite",
        page: 1,
        limit: 10,
      },
      columns,
      columnsWindowed: false,
      headerCheckbox: false,
      activate,
    });
    expect(input.rowCount).toBe(2);
    expect(input.rows).toEqual(ROWS);
    expect(input.firstRowIndex).toBe(0);
    input.onActivate({ row: 5, col: 0 });
    input.onActivate({ row: 0, col: 9 });
    expect(activate).not.toHaveBeenCalled();
    input.onActivate({ row: 1, col: 0 });
    expect(activate).toHaveBeenCalledWith(ROWS[1], "c0");
  });

  it("does nothing on activate when nothing opens a cell", () => {
    const input = cellNavigationInput<Row, string>({
      source: {
        rows: ROWS,
        total: 2,
        paginationMode: "paged",
        page: 1,
        limit: 10,
      },
      columns,
      columnsWindowed: false,
      headerCheckbox: false,
    });
    expect(() => {
      input.onActivate({ row: 0, col: 0 });
    }).not.toThrow();
  });
});

describe("exportPageOnly", () => {
  it("is true only when the export-all notice was raised", () => {
    expect(exportPageOnly([{ kind: "export-all-page" }])).toBe(true);
    expect(exportPageOnly([{ kind: "pin-nested" }])).toBe(false);
    expect(exportPageOnly([])).toBe(false);
  });
});

describe("toolbar prop builders", () => {
  const fullscreen = { supported: true, active: true, toggle: vi.fn() };
  const onDensityChange = vi.fn();

  it("always carries density, and fullscreen only when asked and supported", () => {
    expect(
      viewControlsToolbarProps(
        { density: "compact", onDensityChange },
        fullscreen
      )
    ).toEqual({ density: "compact", onDensityChange });
    expect(
      viewControlsToolbarProps(
        { density: "compact", onDensityChange, fullscreen: true },
        { ...fullscreen, supported: false }
      )
    ).toEqual({ density: "compact", onDensityChange });
    expect(
      viewControlsToolbarProps(
        { density: "compact", onDensityChange, fullscreen: true },
        fullscreen
      )
    ).toEqual({
      density: "compact",
      onDensityChange,
      onToggleFullscreen: fullscreen.toggle,
      isFullscreen: true,
    });
  });

  it("offers undo / redo only when wanted and armed", () => {
    const history = {
      enabled: true,
      canUndo: true,
      canRedo: false,
      undo: vi.fn(),
      redo: vi.fn(),
    };
    const labels = { undoEdit: "Undo", redoEdit: "Redo" };
    expect(undoRedoToolbarProps(undefined, history, labels)).toEqual({});
    expect(
      undoRedoToolbarProps(true, { ...history, enabled: false }, labels)
    ).toEqual({});
    expect(undoRedoToolbarProps(true, history, labels)).toEqual({
      onUndo: history.undo,
      onRedo: history.redo,
      canUndo: true,
      canRedo: false,
      undoLabel: "Undo",
      redoLabel: "Redo",
    });
  });

  it("offers print only when wanted and wired", () => {
    const onPrint = vi.fn();
    expect(printToolbarProps(false, onPrint, { print: "Print" })).toEqual({});
    expect(printToolbarProps(true, undefined, { print: "Print" })).toEqual({});
    expect(printToolbarProps(true, onPrint, { print: "Print" })).toEqual({
      onPrint,
      printLabel: "Print",
    });
  });
});

describe("finishShellLive", () => {
  it("lays grid focus, find, fullscreen and the figures onto the shell and leaves the toolbar alone", () => {
    const shell = {
      tableProps: { table: "t" },
      toolbarProps: { search: "s" },
      chromeProps: { density: "normal" },
    };
    const live = {
      find: {
        open: false,
        query: "",
        setOpen: vi.fn(),
        setQuery: vi.fn(),
      },
      gridFocus: { enabled: true },
      fullscreen: { supported: true, active: false, toggle: vi.fn() },
      stats: { count: 2 },
    };
    const finished = finishShellLive(shell, live) as typeof shell &
      Record<string, unknown>;
    expect(finished.gridFocus).toBe(live.gridFocus);
    expect(finished.find).toBe(live.find);
    expect(finished.fullscreen).toBe(live.fullscreen);
    expect(finished.selectionStats).toBe(live.stats);
    expect(finished.chromeProps).toBe(shell.chromeProps);
    expect(finished.tableProps).toEqual({
      table: "t",
      gridFocus: live.gridFocus,
    });
    expect(finished.toolbarProps).toBe(shell.toolbarProps);
  });
});

describe("overlayChromeExtras", () => {
  function makeOverlayChrome(
    overrides: Partial<Parameters<typeof overlayChromeExtras>[1]> = {}
  ): Parameters<typeof overlayChromeExtras>[1] {
    return {
      droppedColumns: [],
      columnLayout: {
        visibleColumns: [{ key: "name" }, { key: "score" }],
        state: {
          pinned: {
            [ACTIONS_COLUMN_KEY]: "end",
            [REORDER_COLUMN_KEY]: "start",
          },
          widths: { name: 120 },
          collapsedGroups: ["g"],
        },
        pinOffset: vi.fn(),
        setWidth: vi.fn(),
        toggleColumnGroup: vi.fn(),
        setName: vi.fn(),
      },
      table: { dir: "ltr" },
      source: { rows: [] },
      rowMutations: { canAdd: true, addRow: vi.fn() },
      editingRows: ROWS,
      tree: { entries: [] },
      grouping: { entries: [] },
      editing: { active: null },
      detail: {
        render: vi.fn(),
        expansion: {
          expandedIds: new Set<string>(),
          isExpanded: () => false,
          toggle: vi.fn(),
        },
      },
      rowPinning: {
        state: { top: [], bottom: [] },
        pin: vi.fn(),
        unpin: vi.fn(),
      },
      rowActions: { open: vi.fn() },
      columnGroups: [{ key: "g" }],
      hasRowActions: true,
      ...overrides,
    };
  }

  function makeShell(chromeProps: {
    resizableColumns?: boolean;
    enableColumnMenu?: boolean;
    onColumnRename?: unknown;
  }) {
    return {
      tableProps: { table: { columns: [], base: true }, keep: 1 },
      toolbarProps: { search: "s" },
      autoSizeColumns: "shellAll",
      autoSizeColumn: "shellOne",
      chromeProps,
    };
  }

  it("reads the channels it is given and keeps the base as its chrome", () => {
    const chrome = makeOverlayChrome({});
    const editing = { armed: true };
    const out = overlayChromeExtras(makeShell({}), chrome, {
      editing,
    }) as ReturnType<typeof makeShell> & Record<string, unknown>;
    expect(out.chrome).toBe(chrome);
    expect((out.tableProps as Record<string, unknown>).editing).toBe(editing);
  });

  it("draws the columns the chrome resolved for this device", () => {
    const columns = [{ key: "score" }];
    const out = overlayChromeExtras(
      makeShell({}),
      makeOverlayChrome({ columns })
    ) as ReturnType<typeof makeShell> & Record<string, unknown>;
    expect((out.table as { columns: unknown }).columns).toBe(columns);
  });

  it("carries every extra into the table and toolbar props", () => {
    const chrome = makeOverlayChrome({
      autoSizeColumns: "chromeAll",
      autoSizeColumn: "chromeOne",
    });
    const onColumnRename = vi.fn();
    const shell = makeShell({
      resizableColumns: true,
      enableColumnMenu: true,
      onColumnRename,
    });
    const out = overlayChromeExtras(shell, chrome) as ReturnType<
      typeof makeShell
    > &
      Record<string, unknown>;
    const layout = chrome.columnLayout;
    const table = {
      base: true,
      dir: "ltr",
      columns: layout.visibleColumns,
    };
    expect(out.chrome).toBe(chrome);
    expect(out.source).toBe(chrome.source);
    expect(out.table).toEqual(table);
    expect(out.autoSizeColumns).toBe("chromeAll");
    expect(out.autoSizeColumn).toBe("chromeOne");
    expect(out.hasRowActions).toBe(true);
    expect(out.chromeProps).toBe(shell.chromeProps);
    expect(out.toolbarProps).toEqual({
      search: "s",
      onAddRow: chrome.rowMutations?.addRow,
    });
    expect(out.tableProps).toEqual({
      keep: 1,
      table,
      rows: ROWS,
      actionsPinned: true,
      reorderPinned: true,
      tree: chrome.tree,
      grouping: chrome.grouping,
      editing: chrome.editing,
      renderRowDetail: chrome.detail?.render,
      expansion: chrome.detail?.expansion,
      rowPinning: chrome.rowPinning,
      rowActions: chrome.rowActions,
      pinOffset: layout.pinOffset,
      setWidth: layout.setWidth,
      columnWidths: layout.state.widths,
      collapsedColumnGroups: ["g"],
      columnGroups: chrome.columnGroups,
      onToggleColumnGroup: layout.toggleColumnGroup,
      onRenameColumn: layout.setName,
    });
  });

  it("drops columns, keeps the shell's auto-size and gates the setters", () => {
    const chrome = makeOverlayChrome({
      droppedColumns: ["score"],
      rowMutations: { canAdd: false, addRow: vi.fn() },
      detail: undefined,
      columnLayout: {
        ...makeOverlayChrome().columnLayout,
        state: { pinned: {}, widths: {} },
      },
    });
    const out = overlayChromeExtras(
      makeShell({ enableColumnMenu: true }),
      chrome
    ) as ReturnType<typeof makeShell> & Record<string, unknown>;
    const tableProps = out.tableProps as Record<string, unknown>;
    expect((out.table as { columns: unknown }).columns).toEqual([
      { key: "name" },
    ]);
    expect(out.autoSizeColumns).toBe("shellAll");
    expect(out.autoSizeColumn).toBe("shellOne");
    expect(
      (out.toolbarProps as Record<string, unknown>).onAddRow
    ).toBeUndefined();
    expect(tableProps.actionsPinned).toBe(false);
    expect(tableProps.reorderPinned).toBe(false);
    expect(tableProps.renderRowDetail).toBeUndefined();
    expect(tableProps.expansion).toBeUndefined();
    expect(tableProps.setWidth).toBeUndefined();
    // A column menu without a rename handler offers no rename.
    expect(tableProps.onRenameColumn).toBeUndefined();
    expect(tableProps.collapsedColumnGroups).toBeUndefined();
  });

  it("offers no rename when the column menu is off", () => {
    const out = overlayChromeExtras(
      makeShell({ onColumnRename: vi.fn() }),
      makeOverlayChrome()
    );
    expect(
      (out.tableProps as Record<string, unknown>).onRenameColumn
    ).toBeUndefined();
  });
});

describe("finishShellBody", () => {
  function makeShell(contributions: {
    grouping?: { readonly entries: readonly unknown[] };
    tree?: { readonly entries: readonly unknown[] };
  }) {
    return {
      tableProps: {
        virtualScrollRef: "shellRef" as string,
        columnWindow: "shellWindow",
        keep: 1,
        ...contributions,
      },
      toolbarProps: { search: "s" },
    };
  }

  function makeBody(overrides: Record<string, unknown> = {}) {
    return {
      virtualization: {
        enabled: true,
        rows: ["r1", "r2"],
        paddingTop: 10,
        paddingBottom: 20,
        measureElement: "measure",
        measureRowPair: "pair",
      },
      loadMoreRef: "loadMore",
      canLoadMore: true,
      virtualScrollRef: "bodyRef" as string,
      pinnedTopRows: ["pt"],
      pinnedBottomRows: ["pb"],
      pinnedSummaryTop: ["st"],
      pinnedSummaryBottom: ["sb"],
      ...overrides,
    };
  }

  const compose = vi.fn(
    (first: string, second: string) => `${first}+${second}`
  );

  it("lays the window, pins, sentinel and composed scroll ref onto the shell", () => {
    const shell = makeShell({});
    const out = finishShellBody(
      shell,
      makeBody({ columnWindow: "bodyWindow" }),
      compose
    ) as ReturnType<typeof makeShell> & Record<string, unknown>;
    expect(compose).toHaveBeenCalledWith("shellRef", "bodyRef");
    expect(out.loadMoreRef).toBe("loadMore");
    expect(out.canLoadMore).toBe(true);
    expect(out.tableProps).toEqual({
      keep: 1,
      pinnedTopRows: ["pt"],
      pinnedBottomRows: ["pb"],
      pinnedSummaryTop: ["st"],
      pinnedSummaryBottom: ["sb"],
      rowEntries: ["r1", "r2"],
      rowWindowed: true,
      paddingTop: 10,
      paddingBottom: 20,
      measureElement: "measure",
      measureRowPair: "pair",
      columnWindow: "bodyWindow",
      grouping: undefined,
      tree: undefined,
      virtualScrollRef: "shellRef+bodyRef",
    });
    // An infinite list that loads more still draws no rows-per-page control.
    expect(out.toolbarProps).toEqual({ search: "s" });
  });

  it("keeps the shell's column window and hides row entries when not windowed", () => {
    const out = finishShellBody(
      makeShell({}),
      makeBody({
        canLoadMore: false,
        virtualization: {
          enabled: false,
          rows: ["r1"],
          paddingTop: 0,
          paddingBottom: 0,
        },
      }),
      compose
    );
    const tableProps = out.tableProps as Record<string, unknown>;
    expect(tableProps.rowEntries).toBeUndefined();
    expect(tableProps.columnWindow).toBe("shellWindow");
    expect(out.toolbarProps).toEqual({ search: "s" });
  });

  it("replaces grouped and tree entries with the windowed ones", () => {
    const grouping = { entries: ["all"], other: 1 };
    const tree = { entries: ["all"], other: 2 };
    const out = finishShellBody(
      makeShell({ grouping, tree }),
      makeBody({
        groupingEntries: ["g1"],
        treeEntries: ["t1"],
        virtualization: {
          enabled: true,
          rows: [],
          paddingTop: 10,
          paddingBottom: 20,
          firstEntry: 7,
        },
      }),
      compose
    );
    const tableProps = out.tableProps as Record<string, unknown>;
    // The entries keep their place among all of them.
    expect(tableProps.firstEntry).toBe(7);
    expect(tableProps.grouping).toEqual({ entries: ["g1"], other: 1 });
    expect(tableProps.tree).toEqual({ entries: ["t1"], other: 2 });
    expect(out.toolbarProps).toEqual({ search: "s" });
  });

  it("keeps grouped and tree entries when the body windowed none", () => {
    const grouping = { entries: ["all"] };
    const tree = { entries: ["all"] };
    const out = finishShellBody(
      makeShell({ grouping, tree }),
      makeBody(),
      compose
    );
    const tableProps = out.tableProps as Record<string, unknown>;
    expect(tableProps.grouping).toBe(grouping);
    expect(tableProps.tree).toBe(tree);
  });
});

describe("selection scope publication", () => {
  it("preserves runtimes that omit optional scope metadata", () => {
    const selectedIds = new Set(["a"]);
    const replace = vi.fn();
    const publisher = new TableRuntimePublisher<Row>();
    const published = stagedView(
      publisher,
      makeChrome({
        table: { labels: {}, selection: { selectedIds, replace } },
      }),
      {}
    );
    expect(published.selection).toEqual({ selectedIds, replace });
    expect(published.selection).not.toHaveProperty("allMatching");
    expect(published.selection).not.toHaveProperty("acrossPages");
  });
  it.each([false, true])(
    "forwards all-matching and source reachability without changing host sets: %s",
    (enabled) => {
      const selectedIds = new Set(["b", "a"]);
      const replace = vi.fn();
      const publisher = new TableRuntimePublisher<Row>();
      const published = stagedView(
        publisher,
        makeChrome({
          table: {
            labels: {},
            selection: {
              selectedIds,
              replace,
              allMatching: enabled,
              acrossPages: enabled,
            },
          },
        }),
        {}
      );
      expect(published.selection).toEqual({
        selectedIds,
        replace,
        allMatching: enabled,
        acrossPages: enabled,
      });
      expect(published.selection?.selectedIds).toBe(selectedIds);
      expect([...selectedIds]).toEqual(["b", "a"]);
      expect(replace).not.toHaveBeenCalled();
    }
  );
});
