import type {
  BulkAction,
  ExportCsvOptions,
  FilterDef,
  FilterTypeSpec,
  RowAction,
} from "@adapttable/core";
import type {
  CommandPaletteOptions,
  ContextMenuOptions,
  NestedTableFor,
  SidePanelOptions,
} from "@adapttable/react";
import type {
  StaticTableFeature,
  TableFeature,
} from "@adapttable/react/features";

import { demoSavedViews, demoUrlSync, type Person } from "../data";
import type { KitFeatureRequests } from "../Demo";
import { pageChrome } from "../shared/pageChrome";

/**
 * The kit factories every demo arms the same way.
 *
 * Each adapter publishes one entry point per feature, so the demo imports the
 * ones it shows and hands them here. Passing the factories rather than naming
 * a kit keeps this file honest: it cannot reach for an adapter the page did
 * not import, and a kit that renamed a factory fails to compile.
 */
export interface KitChromeFactories {
  cards: () => StaticTableFeature;
  search: () => StaticTableFeature;
  urlState: (options?: { readonly key?: string }) => StaticTableFeature;
  cellNavigation: () => StaticTableFeature;
  columnSelectionCheckbox: () => StaticTableFeature;
  densityChooser: () => StaticTableFeature;
  editHistory: () => StaticTableFeature;
  exportCsv: <TRow>(
    options?: boolean | ExportCsvOptions<TRow>
  ) => TableFeature<TRow>;
  fullscreen: () => StaticTableFeature;
  headerFilters: () => StaticTableFeature;
  nestedTable: <TRow>(
    nested: NestedTableFor<TRow>,
    options?: { readonly defaultExpandedRowIds?: readonly string[] }
  ) => TableFeature<TRow>;
  print: (
    onPrint: () => void,
    options?: { readonly button?: boolean }
  ) => StaticTableFeature;
  resizableColumns: () => StaticTableFeature;
  rowActions: <TRow>(
    actions?: readonly RowAction<TRow>[],
    handlers?: {
      readonly onAddRow?: () => unknown;
      readonly onDuplicateRow?: (row: TRow) => unknown;
      readonly onDeleteRow?: (row: TRow) => unknown;
    }
  ) => TableFeature<TRow>;
  rowPinning: () => TableFeature<Person>;
  savedViews: (
    options: ReturnType<typeof demoSavedViews>
  ) => StaticTableFeature;
  undoRedoButtons: () => StaticTableFeature;
  bulkActions: (actions: readonly BulkAction[]) => StaticTableFeature;
  selection: () => StaticTableFeature;
  collapsibleColumnGroups: () => StaticTableFeature;
  columnMenu: (options?: {
    readonly onRename?: (key: string, name: string) => void;
  }) => StaticTableFeature;
  commandPalette: (
    options?: boolean | CommandPaletteOptions
  ) => StaticTableFeature;
  contextMenu: <TRow>(
    options?: boolean | ContextMenuOptions<TRow>
  ) => TableFeature<TRow>;
  filters: <TRow>(
    defs: readonly FilterDef<TRow>[],
    options?: {
      readonly mode?: "popover" | "drawer" | "header";
      readonly fields?: boolean;
    }
  ) => TableFeature<TRow>;
  filterTypes: (specs: readonly FilterTypeSpec[]) => StaticTableFeature;
  findInTable: () => StaticTableFeature;
  selectionStats: () => StaticTableFeature;
  sidePanel: (options: SidePanelOptions) => StaticTableFeature;
  statusBar: () => StaticTableFeature;
  /**
   * The kit-drawn behaviours: grouping controls, an editor, a grip.
   *
   * Written against `Person` rather than a free row type — each takes a
   * row-typed handler, so a generic slot could not accept the kit's own
   * factory without erasing exactly the type the handler needs.
   */
  batchEditing: (
    onBatchEdit: NonNullable<KitFeatureRequests["batchEditing"]>
  ) => TableFeature<Person>;
  editing: (
    onCellEdit: NonNullable<KitFeatureRequests["editing"]>,
    extras?: KitFeatureRequests["editingExtras"]
  ) => TableFeature<Person>;
  groupingPanel: (
    groupBy: NonNullable<KitFeatureRequests["grouping"]>["groupBy"],
    extras: NonNullable<KitFeatureRequests["grouping"]>["extras"]
  ) => TableFeature<Person>;
  rowEditing: (
    onRowEdit: NonNullable<KitFeatureRequests["rowEditing"]>,
    extras?: KitFeatureRequests["editingExtras"]
  ) => TableFeature<Person>;
  rowReorder: (
    onRowReorder: NonNullable<KitFeatureRequests["rowReorder"]>["onRowReorder"],
    options: NonNullable<KitFeatureRequests["rowReorder"]>["options"]
  ) => TableFeature<Person>;
  tree: (
    options: NonNullable<KitFeatureRequests["tree"]>
  ) => TableFeature<Person>;
}

/** The demo switches that decide which of those a page shows. */
export interface KitChromeFlags {
  cellNavigation?: boolean;
  /** The footer strip. */
  statusBar?: boolean;
  columnSelectionCheckbox?: boolean;
  densityChooser?: boolean;
  editing?: boolean;
  exportCsv?: boolean | ExportCsvOptions<Person>;
  focused?: boolean;
  fullscreen?: boolean;
  headerFilters?: boolean;
  /** The nested-table definition, when the page shows one. */
  nested?: NestedTableFor<Person>;
  /** Which nested rows start open. */
  nestedOpenIds?: readonly string[];
  onPrint?: () => void;
  printButton?: boolean;
  undoRedoButtons?: boolean;
  urlKey?: string;
  /** Bulk actions are what turn row selection on. */
  bulkActions?: boolean;
  /** Row selection with no bulk bar. */
  rowSelection?: boolean;
  bulkActionList: readonly BulkAction[];
  /** Column groups collapse unless a page turned them off. */
  collapsibleColumnGroups?: boolean;
  columnMenu?: boolean;
  /** Whether this page draws the trailing row-actions column. */
  /** The trailing actions column, with the actions it offers. */
  rowActions?: readonly RowAction<Person>[];
  commandPalette?: boolean | CommandPaletteOptions;
  contextMenu?: boolean | ContextMenuOptions<Person>;
  /** The Filters control. */
  filterControls?: boolean;
  /** Where the filter panel opens. */
  filtersMode?: "popover" | "drawer" | "header";
  /** Draw the per-field form. */
  filterFields?: boolean;
  filterDefs: readonly FilterDef<Person>[];
  filterTypeSpecs: readonly FilterTypeSpec[];
  sidePanel?: SidePanelOptions;
  /** What the shared props builder asked this kit to draw. */
  kitFeatures?: KitFeatureRequests;
}

/**
 * Arm the chrome this page shows.
 *
 * The props on `<DataTable>` still CONFIGURE each one — which panels, which
 * label, which handler — but the import is what brings it, so a page that
 * shows no Columns menu never downloads one. That is the demo's whole claim,
 * made the same way a reader would make it.
 */
export function kitChromeFeatures(
  kit: KitChromeFactories,
  flags: KitChromeFlags
): readonly TableFeature<Person>[] {
  const rich = !flags.focused;
  return [
    kit.search(),
    kit.cards(),
    // The source holds the page and its filters; density, find and views are
    // the table's own, under the same key.
    ...(demoUrlSync(flags.urlKey) ? [kit.urlState({ key: flags.urlKey })] : []),
    ...(flags.cellNavigation || flags.editing || flags.urlKey === "live"
      ? [kit.cellNavigation()]
      : []),
    ...(flags.columnSelectionCheckbox ? [kit.columnSelectionCheckbox()] : []),
    ...(flags.densityChooser ? [kit.densityChooser()] : []),
    ...(flags.fullscreen ? [kit.fullscreen()] : []),
    ...(flags.onPrint
      ? [kit.print(flags.onPrint, { button: flags.printButton })]
      : []),
    ...(flags.undoRedoButtons ? [kit.undoRedoButtons()] : []),
    ...(flags.editing ? [kit.editHistory()] : []),
    ...((flags.exportCsv ?? rich)
      ? [kit.exportCsv<Person>(flags.exportCsv ?? true)]
      : []),
    ...(rich ? [kit.savedViews(demoSavedViews(flags.urlKey))] : []),
    ...(flags.headerFilters ? [kit.headerFilters()] : []),
    ...(flags.nested
      ? [
          kit.nestedTable<Person>(flags.nested, {
            defaultExpandedRowIds: flags.nestedOpenIds,
          }),
        ]
      : []),
    // Only when the page actually shows the trailing actions column: composing
    // it always would add a column, and every column index with it.
    ...(flags.rowActions ? [kit.rowActions<Person>(flags.rowActions)] : []),
    ...alwaysOn(kit, flags),
    ...panelChrome(kit, flags, rich),
    ...kitDrawn(kit, flags.kitFeatures ?? {}),
  ];
}

/**
 * The chrome a page asks for by prop, armed by the matching import.
 *
 * Only the two menus are unconditional: they answer a keystroke rather than
 * occupying the table, so a page that never opens one pays a factory call.
 * The rest follow their own switch.
 */
function alwaysOn(
  kit: KitChromeFactories,
  flags: KitChromeFlags
): readonly TableFeature<Person>[] {
  const chrome = pageChrome(flags);
  return [
    ...(chrome.resizableColumns ? [kit.resizableColumns()] : []),
    ...(chrome.statusBar ? [kit.statusBar()] : []),
    ...(chrome.selectionStats ? [kit.selectionStats()] : []),
    ...(chrome.findInTable ? [kit.findInTable()] : []),
    kit.commandPalette(chrome.commandPalette),
    kit.contextMenu<Person>(chrome.contextMenu),
  ];
}

/** Whether the page shows row checkboxes with no bulk bar. */
function selectsRows(flags: KitChromeFlags): boolean {
  return Boolean(
    flags.rowSelection ??
    (flags.columnSelectionCheckbox === true || pageChrome(flags).selectionStats)
  );
}

/** The menus and panels a page shows unless it is a focused one. */
function panelChrome(
  kit: KitChromeFactories,
  flags: KitChromeFlags,
  rich: boolean
): readonly TableFeature<Person>[] {
  return [
    ...(flags.collapsibleColumnGroups ? [kit.collapsibleColumnGroups()] : []),
    ...((flags.columnMenu ?? rich)
      ? [
          kit.columnMenu(
            flags.kitFeatures?.columnRename
              ? { onRename: flags.kitFeatures.columnRename }
              : undefined
          ),
        ]
      : []),
    ...(flags.sidePanel ? [kit.sidePanel(flags.sidePanel)] : []),
    ...(selectsRows(flags) ? [kit.selection()] : []),
    ...((flags.bulkActions ?? rich)
      ? [kit.bulkActions(flags.bulkActionList)]
      : []),
    ...((flags.filterControls ?? rich)
      ? [
          kit.filters<Person>(flags.filterDefs, {
            mode: flags.filtersMode,
            fields: flags.filterFields,
          }),
          kit.filterTypes(flags.filterTypeSpecs),
        ]
      : []),
  ];
}

/**
 * The behaviours only this kit can draw.
 *
 * Core owns what grouping, editing and reordering DO; each of these draws the
 * part the reader touches — grouping panel and headers, editor, grip — so the
 * demo has to reach for the kit's own factory, not core's.
 */
function kitDrawn(
  kit: KitChromeFactories,
  asked: KitFeatureRequests
): readonly TableFeature<Person>[] {
  return [
    ...(asked.editing ? [kit.editing(asked.editing, asked.editingExtras)] : []),
    ...(asked.rowEditing
      ? [kit.rowEditing(asked.rowEditing, asked.editingExtras)]
      : []),
    ...(asked.batchEditing ? [kit.batchEditing(asked.batchEditing)] : []),
    ...(asked.grouping
      ? [kit.groupingPanel(asked.grouping.groupBy, asked.grouping.extras)]
      : []),
    ...(asked.rowPinning ? [kit.rowPinning()] : []),
    ...(asked.rowMutations
      ? [kit.rowActions<Person>(undefined, asked.rowMutations)]
      : []),
    ...(asked.tree ? [kit.tree(asked.tree)] : []),
    ...(asked.rowReorder
      ? [
          kit.rowReorder(
            asked.rowReorder.onRowReorder,
            asked.rowReorder.options
          ),
        ]
      : []),
  ];
}
