import { describe, expect, it, vi } from "vitest";

import type { Command } from "../actions/commandRegistry";
import { columnResizeHandleProps } from "../columns/columnResize";
import type { ExportWriter } from "../export/exportWriter";
import type { FilterTypeSpec } from "../filters/filterRegistry";
import type { AssemblyFns } from "../layout/leanAssembly";
import { buildBodyCells } from "../rows/cellSpan";
import {
  extraCoveredTableSlots,
  inflateBodyCellRowSpans,
  insertExtraRows,
  insertExtrasBeforeRows,
} from "../rows/extraRows";
import { extraHostFillStyle } from "../rows/rowPresentation";
import { createMemoryAdapter } from "../url/historyAdapter";
import { coreVirtualize } from "../virtual/windowMath";
import {
  coreBatchEditing,
  coreBulkActions,
  coreCellNavigation,
  coreCellSpan,
  coreCollapsibleColumnGroups,
  coreColumnGroups,
  coreColumnMenu,
  coreColumnSelectionCheckbox,
  coreCommandPalette,
  coreContextMenu,
  coreDensityChooser,
  coreDirtyIndicators,
  coreEditHistory,
  coreEditing,
  coreExportCsv,
  coreExtraRows,
  type CoreFeature,
  coreFeature,
  coreFilters,
  coreFilterTypes,
  coreFindInTable,
  coreFitColumns,
  coreFullscreen,
  coreGrouping,
  coreGroupingPanel,
  coreHeaderFilters,
  coreMultiSort,
  coreNestedTable,
  corePinnedSummaryRows,
  corePrint,
  coreResizableColumns,
  coreRowActions,
  coreRowAppearance,
  coreRowDetail,
  coreRowEditing,
  type CoreRowFeatureRegistrar,
  coreRowPinning,
  coreSavedViews,
  coreSelection,
  coreSelectionStats,
  coreSidePanel,
  coreStatusBar,
  coreTree,
  coreUndoRedoButtons,
  coreUrlState,
} from "./coreFeatures";
import { applyTableFeatures } from "./featurePatch";

function patch(factory: CoreFeature<never, never>): Record<string, unknown> {
  const result = factory.apply?.({});
  if (result === undefined) throw new Error("factory produced no patch");
  return { ...result };
}

function mockHost() {
  return {
    registerFilterType: vi.fn(),
    registerWriter: vi.fn(),
    registerPanel: vi.fn(),
    registerCommand: vi.fn(),
    registerContextMenuItems: vi.fn(),
  } satisfies CoreRowFeatureRegistrar;
}

const flagFactories = {
  columnMenu: coreColumnMenu,
  headerFilters: coreHeaderFilters,
  statusBar: coreStatusBar,
  undoRedoButtons: coreUndoRedoButtons,
  multiSort: coreMultiSort,
  fitColumns: coreFitColumns,
  columnSelectionCheckbox: coreColumnSelectionCheckbox,
  densityChooser: coreDensityChooser,
  dirtyIndicators: coreDirtyIndicators,
  findInTable: coreFindInTable,
  fullscreen: coreFullscreen,
  selectionStats: coreSelectionStats,
};

const command: Command = { key: "go", label: "Go", onSelect: () => undefined };

describe("coreFeatures — flag features", () => {
  it.each([
    ["columnMenu", "column-menu", { enableColumnMenu: true }],
    ["headerFilters", "header-filters", { headerFilters: true }],
    ["statusBar", "status-bar", { statusBar: true }],
    ["undoRedoButtons", "undo-redo-buttons", { undoRedoButtons: true }],
    ["multiSort", "multi-sort", { multiSort: true }],
    ["fitColumns", "fit-columns", { fitColumns: true }],
    [
      "columnSelectionCheckbox",
      "column-selection-checkbox",
      { columnSelectionCheckbox: true },
    ],
    ["densityChooser", "density-chooser", { densityChooser: true }],
    ["dirtyIndicators", "dirty-indicators", { dirtyIndicators: true }],
    ["findInTable", "find-in-table", { findInTable: true }],
    ["fullscreen", "fullscreen", { fullscreen: true }],
    ["selectionStats", "selection-stats", { selectionStats: true }],
  ] as const)("%s has id %s and writes its flag", (name, id, expected) => {
    const made = flagFactories[name]();
    expect(made.id).toBe(id);
    expect(patch(made)).toEqual(expected);
    expect(made.setup).toBeUndefined();
  });
});

describe("coreFeatures — column groups", () => {
  const COLUMNS = [
    { key: "name", group: "Contact" },
    { key: "role", group: "Contact" },
  ];

  it("columnGroups supplies the header planners and nothing else", () => {
    const made = coreColumnGroups();
    expect(made.id).toBe("column-groups");
    const written = patch(made);
    expect(Object.keys(written)).toEqual(["assembly"]);
    const assembly = written.assembly as Partial<AssemblyFns<unknown>>;
    expect(assembly.groupedHeaderPlan?.(COLUMNS)).not.toBeNull();
    expect(assembly.groupedHeaderRows?.(COLUMNS)).not.toBeNull();
  });

  it("collapsibleColumnGroups arms the toggle and draws the headers too", () => {
    const made = coreCollapsibleColumnGroups();
    expect(made.id).toBe("collapsible-column-groups");
    const written = patch(made);
    expect(written.collapsibleColumnGroups).toBe(true);
    const assembly = written.assembly as Partial<AssemblyFns<unknown>>;
    expect(assembly.groupedHeaderPlan?.(COLUMNS)).not.toBeNull();
  });
});

describe("coreFeatures — configured features", () => {
  it("selection carries the host's ids and stays the table's own when they are omitted", () => {
    const getId = (row: { id: string }) => row.id;
    const onSelectionChange = vi.fn();
    expect(patch(coreSelection())).toEqual({ selectable: true });
    expect(
      patch(
        coreSelection({
          getId,
          selectedIds: ["a"],
          defaultSelectedIds: ["b"],
          onSelectionChange,
        })
      )
    ).toEqual({
      selectable: true,
      selectionGetId: getId,
      selectedIds: ["a"],
      defaultSelectedIds: ["b"],
      onSelectionChange,
    });
  });

  it("feature writes an ad-hoc patch, empty by default", () => {
    const made = coreFeature("audit", { statusBar: true });
    expect(made.id).toBe("audit");
    expect(patch(made)).toEqual({ statusBar: true });
    expect(patch(coreFeature("bare"))).toEqual({});
  });

  it("cellSpan writes the getter, the appearance and its assembly", () => {
    const getCellSpan = vi.fn();
    const made = coreCellSpan(getCellSpan, { appearance: "plain" });
    expect(made.id).toBe("cell-span");
    expect(patch(made)).toEqual({
      getCellSpan,
      cellSpanAppearance: "plain",
      assembly: { buildBodyCells },
    });
  });

  it("extraRows writes the list and its assembly", () => {
    const rows = [{ key: "sep", kind: "separator" as const }];
    const made = coreExtraRows(rows);
    expect(made.id).toBe("extra-rows");
    expect(patch(made)).toEqual({
      extraRows: rows,
      assembly: {
        insertExtraRows,
        insertExtrasBeforeRows,
        extraHostFillStyle,
        inflateBodyCellRowSpans,
        extraCoveredTableSlots,
      },
    });
  });

  it("cellSpan and extraRows compose their assemblies", () => {
    const resolved: Record<string, unknown> = applyTableFeatures({
      features: [coreCellSpan(vi.fn()), coreExtraRows([])],
    });
    expect(resolved.assembly).toEqual({
      buildBodyCells,
      insertExtraRows,
      insertExtrasBeforeRows,
      extraHostFillStyle,
      inflateBodyCellRowSpans,
      extraCoveredTableSlots,
    });
  });

  it("pinnedSummaryRows writes the host objects", () => {
    const pinnedRows = { top: [{ id: "t" }] };
    const made = corePinnedSummaryRows(pinnedRows);
    expect(made.id).toBe("pinned-summary-rows");
    expect(patch(made)).toEqual({ pinnedRows });
  });

  it("rowAppearance writes its options as given", () => {
    const rowClassName = vi.fn();
    const made = coreRowAppearance({ rowClassName, rowHeight: 32 });
    expect(made.id).toBe("row-appearance");
    expect(patch(made)).toEqual({ rowClassName, rowHeight: 32 });
  });

  it("resizableColumns writes the flag and the handle props", () => {
    const made = coreResizableColumns();
    expect(made.id).toBe("resizable-columns");
    expect(patch(made)).toEqual({
      resizableColumns: true,
      assembly: { columnResizeHandleProps },
    });
  });

  it("bulkActions writes the actions", () => {
    const actions = [{ key: "archive", label: "Archive", onClick: vi.fn() }];
    const made = coreBulkActions(actions);
    expect(made.id).toBe("bulk-actions");
    expect(patch(made)).toEqual({ selectable: true, bulkActions: actions });
  });

  it("savedViews writes its options", () => {
    const options = { storageKey: "v" };
    const made = coreSavedViews(options);
    expect(made.id).toBe("saved-views");
    expect(patch(made)).toEqual({ savedViews: options });
  });

  it("print writes the handler and hides the button by default", () => {
    const onPrint = vi.fn();
    const made = corePrint(onPrint);
    expect(made.id).toBe("print");
    expect(patch(made)).toEqual({ onPrint, printButton: false });
    expect(patch(corePrint(onPrint, { button: true }))).toEqual({
      onPrint,
      printButton: true,
    });
  });

  it("cellNavigation writes the range callback only when given", () => {
    const made = coreCellNavigation();
    expect(made.id).toBe("cell-navigation");
    expect(patch(made)).toEqual({ cellNavigation: true });
    expect(Object.keys(patch(made))).toEqual(["cellNavigation"]);
    const onRangeChange = vi.fn();
    expect(patch(coreCellNavigation({ onRangeChange }))).toEqual({
      cellNavigation: true,
      onCellRangeChange: onRangeChange,
    });
  });

  it("editHistory writes its options, true by default", () => {
    const made = coreEditHistory();
    expect(made.id).toBe("edit-history");
    expect(patch(made)).toEqual({ editHistory: true });
    expect(patch(coreEditHistory({ depth: 5 }))).toEqual({
      editHistory: { depth: 5 },
    });
  });

  it("editing writes onCellEdit and its extras", () => {
    const onCellEdit = vi.fn();
    const made = coreEditing(onCellEdit, { editActivation: "click" });
    expect(made.id).toBe("editing");
    expect(patch(made)).toEqual({ onCellEdit, editActivation: "click" });
    expect(patch(coreEditing(onCellEdit))).toEqual({ onCellEdit });
  });

  it("rowEditing arms row editing with its handler and extras", () => {
    const onRowEdit = vi.fn();
    const made = coreRowEditing(onRowEdit, { editActivation: "click" });
    expect(made.id).toBe("row-editing");
    expect(patch(made)).toEqual({
      rowEditing: true,
      onRowEdit,
      editActivation: "click",
    });
    expect(patch(coreRowEditing(onRowEdit))).toEqual({
      rowEditing: true,
      onRowEdit,
    });
  });

  it("batchEditing arms batch editing with its handler and extras", () => {
    const onBatchEdit = vi.fn();
    const made = coreBatchEditing(onBatchEdit, { editActivation: "click" });
    expect(made.id).toBe("batch-editing");
    expect(patch(made)).toEqual({
      batchEditing: true,
      onBatchEdit,
      editActivation: "click",
    });
    expect(patch(coreBatchEditing(onBatchEdit))).toEqual({
      batchEditing: true,
      onBatchEdit,
    });
  });

  it("filters writes the definitions", () => {
    const defs = [{ key: "status" }];
    const made = coreFilters(defs);
    expect(made.id).toBe("filters");
    expect(patch(made)).toEqual({ filters: defs });
  });

  it("grouping writes groupBy and its extras", () => {
    const made = coreGrouping("team", { groupAggregates: true });
    expect(made.id).toBe("grouping");
    expect(patch(made)).toEqual({ groupBy: "team", groupAggregates: true });
    expect(patch(coreGrouping(["a", "b"]))).toEqual({
      groupBy: ["a", "b"],
    });
  });

  it("groupingPanel keeps grouping's extras but never an initial groupBy", () => {
    const made = coreGroupingPanel("team", { groupAggregates: true });
    expect(made.id).toBe("grouping-panel");
    expect(patch(made)).toEqual({ groupAggregates: true });
    expect(patch(coreGroupingPanel())).toEqual({});
  });

  it("rowActions writes only what it was given", () => {
    const actions = [{ key: "open", label: "Open", onClick: vi.fn() }];
    const onAddRow = vi.fn();
    const onDuplicateRow = vi.fn();
    const onDeleteRow = vi.fn();
    expect(coreRowActions().id).toBe("row-actions");
    expect(patch(coreRowActions())).toEqual({});
    expect(patch(coreRowActions(actions))).toEqual({
      rowActions: actions,
    });
    expect(
      patch(
        coreRowActions(actions, {
          onAddRow,
          onDuplicateRow,
          onDeleteRow,
          confirmDeleteRow: false,
        })
      )
    ).toEqual({
      rowActions: actions,
      onAddRow,
      onDuplicateRow,
      onDeleteRow,
      confirmDeleteRow: false,
    });
    const handlersOnly = patch(coreRowActions(undefined, { onAddRow }));
    expect(handlersOnly).toMatchObject({ onAddRow });
    expect(handlersOnly).not.toHaveProperty("rowActions");
  });

  it("rowDetail writes the renderer and the expanded ids", () => {
    const renderRowDetail = vi.fn();
    const made = coreRowDetail(renderRowDetail, {
      defaultExpandedRowIds: ["a"],
    });
    expect(made.id).toBe("row-detail");
    expect(patch(made)).toEqual({
      renderRowDetail,
      defaultExpandedRowIds: ["a"],
    });
  });

  it("nestedTable writes the nested table and the expanded ids", () => {
    const nested = vi.fn();
    const made = coreNestedTable(nested, { defaultExpandedRowIds: ["a"] });
    expect(made.id).toBe("nested-table");
    expect(patch(made)).toEqual({
      nestedTable: nested,
      defaultExpandedRowIds: ["a"],
    });
  });

  it("rowPinning arms pinning and writes its options", () => {
    const made = coreRowPinning();
    expect(made.id).toBe("row-pinning");
    expect(patch(made)).toEqual({ rowPinningArmed: true });
    const onPinnedRowIdsChange = vi.fn();
    expect(
      patch(
        coreRowPinning({
          pinnedRowIds: { top: ["a"], bottom: [] },
          onPinnedRowIdsChange,
        })
      )
    ).toEqual({
      rowPinningArmed: true,
      pinnedRowIds: { top: ["a"], bottom: [] },
      onPinnedRowIdsChange,
    });
  });

  it("tree writes its options, empty by default", () => {
    const getSubRows = vi.fn();
    const made = coreTree({ getSubRows });
    expect(made.id).toBe("tree");
    expect(patch(made)).toEqual({ getSubRows });
    expect(patch(coreTree())).toEqual({});
  });

  it("virtualize normalizes a boolean or its knobs", () => {
    const made = coreVirtualize();
    expect(made.id).toBe("virtualize");
    expect(patch(made)).toEqual({ virtualize: true });
    expect(patch(coreVirtualize(false))).toEqual({
      virtualize: false,
    });
    expect(
      patch(coreVirtualize({ virtualizeColumns: true, virtualOverscan: 4 }))
    ).toEqual({
      virtualize: true,
      virtualizeColumns: true,
      virtualOverscan: 4,
    });
  });
});

describe("coreFeatures — registering features", () => {
  it("commandPalette writes its options and registers commands", () => {
    const bare = coreCommandPalette();
    expect(bare.id).toBe("command-palette");
    expect(patch(bare)).toEqual({ commandPalette: true });
    expect(bare.setup).toBeUndefined();

    expect(coreCommandPalette(false).setup).toBeUndefined();
    expect(coreCommandPalette({}).setup).toBeUndefined();
    expect(coreCommandPalette({ commands: [] }).setup).toBeUndefined();

    const options = { commands: [command, { ...command, key: "stop" }] };
    const made = coreCommandPalette(options);
    expect(made.id).toBe("command-palette");
    expect(patch(made)).toEqual({ commandPalette: options });
    const host = mockHost();
    made.setup?.(host);
    expect(host.registerCommand.mock.calls).toEqual([
      [options.commands[0]],
      [options.commands[1]],
    ]);
  });

  it("contextMenu writes its options and registers items", () => {
    const bare = coreContextMenu();
    expect(bare.id).toBe("context-menu");
    expect(patch(bare)).toEqual({ contextMenu: true });
    expect(bare.setup).toBeUndefined();
    expect(coreContextMenu({}).setup).toBeUndefined();

    const items = () => [command];
    const made = coreContextMenu({ items });
    expect(patch(made)).toEqual({ contextMenu: { items } });
    const host = mockHost();
    made.setup?.(host);
    expect(host.registerContextMenuItems).toHaveBeenCalledExactlyOnceWith(
      items
    );
  });

  it("sidePanel writes its options and registers every panel", () => {
    const panels = [{ key: "columns" }, { key: "filters" }];
    const made = coreSidePanel({ panels });
    expect(made.id).toBe("side-panel");
    expect(patch(made)).toEqual({ sidePanel: { panels } });
    const host = mockHost();
    made.setup?.(host);
    expect(host.registerPanel.mock.calls).toEqual([[panels[0]], [panels[1]]]);
  });

  it("filterTypes writes the specs and registers each one", () => {
    const specs = [
      { type: "rating" } as FilterTypeSpec,
      { type: "color" } as FilterTypeSpec,
    ];
    const made = coreFilterTypes(specs);
    expect(made.id).toBe("filter-types");
    expect(patch(made)).toEqual({ filterTypes: specs });
    const host = mockHost();
    made.setup?.(host);
    expect(host.registerFilterType.mock.calls).toEqual([
      [specs[0]],
      [specs[1]],
    ]);
  });

  it("exportCsv writes its options and registers a custom writer", () => {
    const bare = coreExportCsv();
    expect(bare.id).toBe("export-csv");
    expect(patch(bare)).toEqual({ exportCsv: true });
    expect(bare.setup).toBeUndefined();
    expect(coreExportCsv({}).setup).toBeUndefined();

    const writer: ExportWriter = {
      extension: "tsv",
      build: () => ({}) as ReturnType<ExportWriter["build"]>,
    };
    const made = coreExportCsv({ writer });
    expect(patch(made)).toEqual({ exportCsv: { writer } });
    const host = mockHost();
    made.setup?.(host);
    expect(host.registerWriter).toHaveBeenCalledExactlyOnceWith(writer);
  });

  it("urlState hands on its namespace and adapter", () => {
    const adapter = createMemoryAdapter();
    expect(patch(coreUrlState({ key: "left", adapter }))).toEqual({
      urlState: { key: "left", adapter },
    });
    expect(patch(coreUrlState())).toEqual({ urlState: {} });
  });

  it("makes rows selectable with selection or bulk actions, not with a feature of the cells", () => {
    const table = (...features: CoreFeature<never, never>[]) =>
      applyTableFeatures({ features });
    const cells = [coreColumnSelectionCheckbox(), coreSelectionStats()];
    for (const feature of cells) {
      expect(table(feature)).not.toHaveProperty("selectable");
    }
    expect(table(...cells, coreSelection())).toMatchObject({
      selectable: true,
      columnSelectionCheckbox: true,
      selectionStats: true,
    });
    expect(table(coreBulkActions([]))).toMatchObject({ selectable: true });
  });
});
