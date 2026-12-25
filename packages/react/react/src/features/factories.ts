/**
 * Built-in feature factories — one per optional behavior.
 *
 * Import from `@adapttable/react/features` or `@adapttable/<kit>/<feature>`.
 * Each factory is a {@link TableFeature}: host plugins are the same type
 * in the same `features` array.
 */

import {
  type BulkAction,
  type CellSpanOptions,
  type ExtraRow,
  type FilterTypeSpec,
  type GetCellSpan,
  type PinnedRows,
  type PrintOptions,
  type RowHeight,
  type RowStyle,
} from "@adapttable/core";

import type { CommandPaletteOptions } from "../actions/useCommandPalette";
import type { ContextMenuOptions } from "../actions/useTableContextMenu";
import { COLUMN_GROUP_HEADER_RENDER } from "../kit/columnGroupHeader";
import type { SidePanelOptions } from "../props";
import type { UseSavedViewsOptions } from "../url/useSavedViews";
import { BULK_ACTIONS_BAR_RENDER } from "./barRegions";
import { COLUMN_LAYOUT_LIVE_RENDER } from "./column-layout-live";
import { CONTEXT_MENU_REGION_RENDER } from "./contextMenuRegion";
import { KEPT_HEADER_RENDER } from "./keptHeader";
import { MemoryView } from "./queryStringView";
import { SELECTION_LIVE_RENDER } from "./selection-live";
import type {
  FeaturePatch,
  NoCall,
  RowTypedFeature,
  StaticTableFeature,
  TableFeature,
} from "./tableFeature";
import { COLUMN_MENU_ENTRY, SAVED_VIEWS_ENTRY } from "./toolbarRegions";

export type { CellSpanAppearance } from "@adapttable/core";
export type {
  BulkAction,
  CommandPaletteOptions,
  ContextMenuOptions,
  ExtraRow,
  FilterTypeSpec,
  GetCellSpan,
  RowHeight,
  RowStyle,
  SidePanelOptions,
  UseSavedViewsOptions,
};
export type { BatchRowEdit } from "../editing/batchEditing";
export type { RowReorderHandler } from "../rows/rowReorder";
export type { NestedTableFor } from "../tree/nestedTable";
export type { ExportCsvOptions } from "@adapttable/core";
export type { FilterDef } from "@adapttable/core";
export type { GroupSort } from "@adapttable/core";
import {
  type ColumnMenuOptions,
  coreBulkActions,
  coreCellSpan,
  coreCollapsibleColumnGroups,
  coreColumnGroups,
  coreColumnMenu,
  coreColumnSelectionCheckbox,
  coreCommandPalette,
  coreContextMenu,
  coreExtraRows,
  type CoreFeature,
  coreFeature,
  coreFilterTypes,
  coreFitColumns,
  coreHeaderFilters,
  coreMultiSort,
  corePinnedSummaryRows,
  corePrint,
  coreResizableColumns,
  coreRowAppearance,
  coreSavedViews,
  coreSelection,
  coreSidePanel,
  coreStatusBar,
  coreUndoRedoButtons,
  type HeaderFilterOptions,
  type SelectionFeatureOptions,
} from "@adapttable/core/binding";

import {
  COMMAND_PALETTE_RENDER,
  SIDE_PANEL_RENDER,
  STATUS_BAR_RENDER,
} from "./areaRegions";

/**
 * A core feature, as a row-aware feature of this binding. Every built-in
 * here draws nothing of its own beyond the renders it adds, so the core
 * half IS the feature.
 */
function rowAware<TRow>(feature: CoreFeature<TRow>): TableFeature<TRow> {
  return feature;
}

/** The same, for a feature that says nothing about the row type. */
function rowFree(feature: CoreFeature): StaticTableFeature {
  return feature;
}

/** The row is the table's own when the feature is written inside it. @public */
export function feature<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/**
 * A host plugin or an ad-hoc patch, on the same surface as the built-ins.
 *
 * ```ts
 * features={[feature("audit-log", { toolbarSlots: { end: <Audit /> } })]}
 * ```
 *
 * @public
 */
export function feature<TRow>(
  id: string,
  patch?: FeaturePatch<TRow>,
  setup?: TableFeature<TRow>["setup"]
): TableFeature<TRow>;
export function feature<TRow>(
  id: string,
  patch: FeaturePatch<TRow> = {},
  setup?: TableFeature<TRow>["setup"]
): TableFeature<TRow> {
  const base = rowAware(coreFeature(id, patch));
  return setup ? { ...base, setup } : base;
}

/** The row is the table's own when the feature is written inside it. @public */
export function cellSpan<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/**
 * Merge cells that share a value across rows or columns.
 *
 * @public
 */
export function cellSpan<TRow>(
  getCellSpan: GetCellSpan<TRow>,
  options?: CellSpanOptions
): TableFeature<TRow>;
export function cellSpan<TRow>(
  getCellSpan: GetCellSpan<TRow>,
  options?: CellSpanOptions
): TableFeature<TRow> {
  return rowAware(coreCellSpan(getCellSpan, options));
}

/**
 * Inject separator or full-width rows between the data rows.
 *
 * @public
 */
export function extraRows(rows: readonly ExtraRow[]): StaticTableFeature {
  return rowFree(coreExtraRows(rows));
}

/** The row is the table's own when the feature is written inside it. @public */
export function pinnedSummaryRows<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/**
 * Stick host-owned summary objects above and below the scroll body.
 *
 * The objects stay outside the row model: they are not sorted, filtered,
 * grouped, paginated or selected. Lift-a-data-row pinning is a different
 * feature and stays refused on grouped and tree tables.
 *
 * @public
 */
export function pinnedSummaryRows<TRow>(
  pinnedRows: PinnedRows<TRow>
): TableFeature<TRow>;
export function pinnedSummaryRows<TRow>(
  pinnedRows: PinnedRows<TRow>
): TableFeature<TRow> {
  return rowAware(corePinnedSummaryRows(pinnedRows));
}

/** The row is the table's own when the feature is written inside it. @public */
export function rowAppearance<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/**
 * Class, style and height per row.
 *
 * @public
 */
export function rowAppearance<TRow>(options: {
  rowClassName?: (row: TRow, index: number) => string | undefined;
  rowStyle?: RowStyle<TRow>;
  rowHeight?: RowHeight<TRow>;
}): TableFeature<TRow>;
export function rowAppearance<TRow>(options: {
  rowClassName?: (row: TRow, index: number) => string | undefined;
  rowStyle?: RowStyle<TRow>;
  rowHeight?: RowHeight<TRow>;
}): TableFeature<TRow> {
  return rowAware(coreRowAppearance(options));
}

/**
 * Apply the column layout a table is given: the hidden columns, order, pins
 * and widths of `columnLayout` or `defaultColumnLayout`. It draws no control.
 *
 * ```tsx
 * import { columnLayout } from "@adapttable/mantine/column-layout";
 *
 * <DataTable
 *   features={[columnLayout()]}
 *   defaultColumnLayout={{ hidden: ["notes"], pinned: { name: "start" } }}
 *   …
 * />
 * ```
 *
 * @public
 */
export function columnLayout(): StaticTableFeature {
  return {
    ...rowFree(coreFeature("column-layout")),
    renders: [COLUMN_LAYOUT_LIVE_RENDER],
  };
}

/**
 * Add the per-column menu: pin, hide, move, resize, sort.
 *
 * @public
 */
export function columnMenu(options?: ColumnMenuOptions): StaticTableFeature {
  return {
    ...rowFree(coreColumnMenu(options)),
    renders: [COLUMN_LAYOUT_LIVE_RENDER, COLUMN_MENU_ENTRY],
  };
}

/**
 * Let columns be resized by dragging their edge.
 *
 * @public
 */
export function resizableColumns(): StaticTableFeature {
  return {
    ...rowFree(coreResizableColumns()),
    renders: [COLUMN_LAYOUT_LIVE_RENDER],
  };
}

/**
 * Draw spanning headers over grouped columns. A column with `children` puts
 * one header over its leaves; without this feature the leaves render under
 * one flat header row.
 *
 * @public
 */
export function columnGroups(): StaticTableFeature {
  return {
    ...rowFree(coreColumnGroups()),
    renders: [COLUMN_GROUP_HEADER_RENDER],
  };
}

/**
 * Let grouped column headers collapse to a summary. Draws the spanning
 * headers too.
 *
 * @public
 */
export function collapsibleColumnGroups(): StaticTableFeature {
  return {
    ...rowFree(coreCollapsibleColumnGroups()),
    renders: [COLUMN_LAYOUT_LIVE_RENDER, COLUMN_GROUP_HEADER_RENDER],
  };
}

/**
 * Add the command palette, opened with Ctrl/Cmd+K.
 *
 * @public
 */
export function commandPalette(
  options: boolean | CommandPaletteOptions = true
): StaticTableFeature {
  return {
    ...rowFree(coreCommandPalette(options)),
    renders: [COMMAND_PALETTE_RENDER],
  };
}

/** The row is the table's own when the feature is written inside it. @public */
export function contextMenu<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/**
 * Add right-click menus on rows, cells and headers.
 *
 * @public
 */
export function contextMenu<TRow>(
  options?: boolean | ContextMenuOptions<TRow>
): TableFeature<TRow>;
export function contextMenu<TRow>(
  options: boolean | ContextMenuOptions<TRow> = true
): TableFeature<TRow> {
  return {
    ...rowAware(coreContextMenu(options)),
    renders: [COLUMN_LAYOUT_LIVE_RENDER, CONTEXT_MENU_REGION_RENDER],
  };
}

/**
 * Add the side panel of table settings.
 *
 * @public
 */
export function sidePanel(options: SidePanelOptions): StaticTableFeature {
  return { ...coreSidePanel(options), renders: [SIDE_PANEL_RENDER] };
}

/**
 * Let rows be selected, with the selection the host holds or the table's
 * own. Bulk actions select rows too, and read the options given here.
 *
 * ```tsx
 * import { selection } from "@adapttable/mantine/selection";
 *
 * <DataTable features={[selection({ selectedIds, onSelectionChange })]} … />
 * ```
 *
 * @public
 */
export function selection(
  options?: Omit<SelectionFeatureOptions, "getId">
): StaticTableFeature;
/** The row is the table's own when the feature is written inside it. @public */
export function selection<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/**
 * Let rows be selected by an id other than the row key.
 *
 * @public
 */
export function selection<TRow>(
  options: SelectionFeatureOptions<TRow> & {
    readonly getId: (row: TRow) => string;
  }
): TableFeature<TRow>;
export function selection<TRow>(
  options: SelectionFeatureOptions<TRow> = {}
): TableFeature<TRow> | StaticTableFeature {
  const renders = [SELECTION_LIVE_RENDER];
  if (options.getId) return { ...rowAware(coreSelection(options)), renders };
  const { selectedIds, defaultSelectedIds, onSelectionChange } = options;
  return {
    ...rowFree(
      coreSelection({ selectedIds, defaultSelectedIds, onSelectionChange })
    ),
    renders,
  };
}

/**
 * Add actions that run against the selected rows.
 *
 * @public
 */
export function bulkActions(
  actions: readonly BulkAction[]
): StaticTableFeature {
  return {
    ...rowFree(coreBulkActions(actions)),
    renders: [SELECTION_LIVE_RENDER, BULK_ACTIONS_BAR_RENDER],
  };
}

/**
 * Register custom filter types the panel can render.
 *
 * @public
 */
export function filterTypes(
  specs: readonly FilterTypeSpec[]
): StaticTableFeature {
  return rowFree(coreFilterTypes(specs));
}

/**
 * Add a filter control under each column header.
 *
 * @public
 */
export function headerFilters(
  options?: HeaderFilterOptions
): StaticTableFeature {
  return {
    ...rowFree(coreHeaderFilters(options)),
    renders: [KEPT_HEADER_RENDER],
  };
}

/**
 * Let the current view be saved, named and restored.
 *
 * @public
 */
export function savedViews(options: UseSavedViewsOptions): StaticTableFeature {
  return {
    ...rowFree(coreSavedViews(options)),
    // A view is the whole table state, columns included: restoring one writes
    // the layout params back, so this feature has to own the layout they land
    // in. Without it a restored view changes everything except its columns.
    renders: [COLUMN_LAYOUT_LIVE_RENDER, SAVED_VIEWS_ENTRY],
    // A view is captured from a query string. Without `urlState()` the table
    // keeps one in memory, so the address is never touched.
    viewProvider: { Provider: MemoryView },
  };
}

/**
 * Add a print action that lays the table out for paper.
 *
 * @public
 */
export function print(
  onPrint: () => void,
  options: PrintOptions = {}
): StaticTableFeature {
  return rowFree(corePrint(onPrint, options));
}

/**
 * Add the status bar under the table.
 *
 * @public
 */
export function statusBar(): StaticTableFeature {
  return { ...rowFree(coreStatusBar()), renders: [STATUS_BAR_RENDER] };
}

/**
 * Add undo and redo controls for edits.
 *
 * @public
 */
export function undoRedoButtons(): StaticTableFeature {
  return rowFree(coreUndoRedoButtons());
}

/**
 * Allow sorting by more than one column at a time.
 *
 * @public
 */
export function multiSort(): StaticTableFeature {
  return rowFree(coreMultiSort());
}

/**
 * Size columns to their content.
 *
 * @public
 */
export function fitColumns(): StaticTableFeature {
  return {
    ...rowFree(coreFitColumns()),
    renders: [COLUMN_LAYOUT_LIVE_RENDER],
  };
}

/**
 * Add a checkbox to each column header that selects the column's cells. It
 * selects no rows: `selection()` and `bulkActions()` do.
 *
 * @public
 */
export function columnSelectionCheckbox(): StaticTableFeature {
  return rowFree(coreColumnSelectionCheckbox());
}
