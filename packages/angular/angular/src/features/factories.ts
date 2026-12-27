/**
 * Built-in feature factories — one per optional behaviour, each over its
 * `core*` half, so an Angular table turns the same options into the same
 * configuration as every other binding. A kit extends one of these with the
 * components that fill its slots; a host plugin is the same type through
 * {@link feature}.
 */
import {
  type AdaptTableFeature,
  columnLayoutFor,
  FEATURE_IMPLEMENTATIONS,
  groupedHeader,
  injectDensity,
  injectFullscreen,
  type MaybeSignalOptional,
  rowActionsModel,
  selectionModel,
} from "@adapttable/angular";
import {
  type BulkAction,
  type CellSpanOptions,
  type Command,
  type ContextMenuItem,
  type ContextMenuTarget,
  type ExtraRow,
  type GetCellSpan,
  type PinnedRows,
  type PrintOptions,
  type RowHeight,
  type RowStyle,
  type SavedViewsControllerOptions,
  type Shortcut,
} from "@adapttable/core";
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
  coreFeature,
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
  type FeaturePatch,
  FILTER_ENGINE,
  FILTER_ENGINE_IMPL,
  type HeaderFilterOptions,
  type SidePanelEntry,
} from "@adapttable/core/binding";
import { type Signal, type TemplateRef } from "@angular/core";

import { withFeatureCode } from "../featureCode";
import { filtersViewFor } from "../filters/filtersModel";
import { withFeatureNotices } from "./featureNotices";
import { withRowDetailCode } from "./rowDetail";
import { withStatusStrip } from "./statusStrip";
import { withViewState } from "./urlState";

/**
 * Options for `commandPalette`.
 *
 * @public
 */
export interface CommandPaletteOptions {
  /**
   * Extra commands, appended after the built-in ones — the same objects the
   * context menus take, so an action is written once and offered in both.
   */
  readonly commands?: readonly Command[];
  /**
   * The shortcuts. Defaults to Cmd/Ctrl+K opening the palette; pass your own
   * to remap, or `[]` to bind nothing.
   */
  readonly shortcuts?: readonly Shortcut[];
  /** Draw a toolbar control that opens the palette. Off by default. */
  readonly button?: boolean;
  /**
   * Controlled open state. Pass a signal to update it after the feature is
   * created, and pair it with {@link CommandPaletteOptions.onOpenChange}.
   */
  readonly open?: boolean | Signal<boolean>;
  /** Told when the palette asks to open or close. */
  readonly onOpenChange?: (open: boolean) => void;
}

/**
 * Options for `contextMenu`.
 *
 * @public
 */
export interface ContextMenuOptions<TRow> {
  /**
   * Extra entries, appended behind a divider so a custom action is never
   * mistaken for a built-in one.
   */
  readonly items?: (
    target: ContextMenuTarget<TRow>
  ) => readonly ContextMenuItem[];
}

/**
 * One panel in `sidePanel`'s strip.
 *
 * @public
 */
export interface SidePanelPanel extends SidePanelEntry {
  /** The tab's caption. Falls back to the key. */
  readonly label?: string;
  /** What the panel shows: a template, or plain text. */
  readonly content?: TemplateRef<unknown> | string;
}

/**
 * Options for `sidePanel`.
 *
 * @public
 */
export interface SidePanelOptions {
  /** The panels, in tab order. */
  readonly panels: readonly SidePanelPanel[];
  /** Which panel is showing, or `null` when the panel is closed. */
  readonly open: string | null;
  /** Called with the panel to show, or `null` when it should close. */
  readonly onOpenChange: (key: string | null) => void;
  /**
   * Which edge to dock to. `"end"` (default) is the right in a left-to-right
   * table and the left in a right-to-left one.
   */
  readonly side?: "start" | "end";
}

/**
 * Class, style and height per row, for {@link rowAppearance}.
 *
 * @public
 */
export interface RowAppearanceOptions<TRow> {
  /** A class for each row. */
  readonly rowClassName?: (row: TRow, index: number) => string | undefined;
  /** Inline styles for each row. */
  readonly rowStyle?: RowStyle<TRow>;
  /** A fixed row height, or one per row. */
  readonly rowHeight?: RowHeight<TRow>;
}

/** A feature that turns filters on brings the view the table draws from. */
function filtersFeature(base: AdaptTableFeature): AdaptTableFeature {
  return withFeatureCode(
    base,
    FEATURE_IMPLEMENTATIONS.filtersView,
    filtersViewFor
  );
}

/** A patch that lists row actions brings what runs them. */
function rowActionsRun(base: AdaptTableFeature): AdaptTableFeature {
  return withFeatureCode(
    base,
    FEATURE_IMPLEMENTATIONS.rowActions,
    rowActionsModel
  );
}

/** A feature that makes rows selectable brings the selection it runs on. */
function selectionFeature(base: AdaptTableFeature): AdaptTableFeature {
  return withFeatureCode(
    base,
    FEATURE_IMPLEMENTATIONS.selection,
    selectionModel
  );
}

/** Saved views hold the layout too, and capture the view from a query string. */
function savedViewsCode(base: AdaptTableFeature): AdaptTableFeature {
  return withViewState(layoutFeature(base));
}

/** A feature that lets a reader change the density brings its state. */
function densityFeature(base: AdaptTableFeature): AdaptTableFeature {
  return withFeatureCode(base, FEATURE_IMPLEMENTATIONS.density, injectDensity);
}

/** A feature that adds the fullscreen button brings what it runs. */
function fullscreenFeature(base: AdaptTableFeature): AdaptTableFeature {
  return withFeatureCode(
    base,
    FEATURE_IMPLEMENTATIONS.fullscreen,
    injectFullscreen
  );
}

/**
 * The code an option runs on, for a patch that sets the option without its
 * factory. A filter patch brings no engine: its filters run on the one a
 * filters feature beside it brings.
 */
const OPTION_CODE: Readonly<
  Record<string, (base: AdaptTableFeature) => AdaptTableFeature>
> = {
  filters: filtersFeature,
  headerFilters: filtersFeature,
  resizableColumns: layoutFeature,
  enableColumnMenu: layoutFeature,
  fitColumns: layoutFeature,
  collapsibleColumnGroups: layoutFeature,
  savedViews: savedViewsCode,
  densityChooser: densityFeature,
  fullscreen: fullscreenFeature,
  virtualize: withFeatureNotices,
  groupBy: withFeatureNotices,
  pinnedRowIds: withFeatureNotices,
  onPinnedRowIdsChange: withFeatureNotices,
  exportCsv: withFeatureNotices,
  rowEditing: withFeatureNotices,
  batchEditing: withFeatureNotices,
  renderRowDetail: withRowDetailCode,
  nestedTable: withRowDetailCode,
  statusBar: withStatusStrip,
  selectionStats: withStatusStrip,
  rowActions: rowActionsRun,
  selectable: selectionFeature,
  bulkActions: selectionFeature,
};

/**
 * A host plugin or an ad-hoc patch, on the same surface as the built-ins.
 *
 * ```ts
 * features = [feature("audit-log", { statusBar: true }, (host) => …)];
 * ```
 *
 * @param id - The feature's stable id.
 * @param patch - The configuration it merges into the table.
 * @param setup - Registrations against the live table.
 * @returns The feature.
 *
 * @public
 */
export function feature(
  id: string,
  patch: FeaturePatch = {},
  setup?: AdaptTableFeature["setup"]
): AdaptTableFeature {
  let base: AdaptTableFeature = coreFeature(id, patch);
  for (const [option, withCode] of Object.entries(OPTION_CODE)) {
    if (patch[option]) base = withCode(base);
  }
  return setup ? { ...base, setup } : base;
}

/**
 * Merge cells that share a value across rows or columns.
 *
 * @param getCellSpan - How far each cell spans.
 * @param cellSpanAppearance - How a merged cell looks.
 * @returns The feature.
 *
 * @public
 */
export function cellSpan<TRow>(
  getCellSpan: GetCellSpan<TRow>,
  options?: CellSpanOptions
): AdaptTableFeature {
  return coreCellSpan(getCellSpan, options);
}

/**
 * Separator or full-width rows between the data rows. A full-width row's
 * `render` returns an `ng-template`, a standalone component, or text.
 *
 * @param rows - The rows and where each goes.
 * @returns The feature.
 *
 * @public
 */
export function extraRows(rows: readonly ExtraRow[]): AdaptTableFeature {
  return coreExtraRows(rows);
}

/**
 * Host-owned summary rows stuck above and below the body.
 *
 * @param pinnedRows - The rows above and below.
 * @returns The feature.
 *
 * @public
 */
export function pinnedSummaryRows<TRow>(
  pinnedRows: PinnedRows<TRow>
): AdaptTableFeature {
  return corePinnedSummaryRows(pinnedRows);
}

/**
 * Class, style and height per row.
 *
 * @param options - See {@link RowAppearanceOptions}.
 * @returns The feature.
 *
 * @public
 */
export function rowAppearance<TRow>(
  options: RowAppearanceOptions<TRow>
): AdaptTableFeature {
  return coreRowAppearance<unknown>({ ...options });
}

/** A feature that reads or changes the column layout brings what applies it. */
function layoutFeature(base: AdaptTableFeature): AdaptTableFeature {
  return withFeatureCode(
    base,
    FEATURE_IMPLEMENTATIONS.columnLayout,
    columnLayoutFor
  );
}

/** A feature that draws the columns' groups brings their header rows. */
function groupedFeature(base: AdaptTableFeature): AdaptTableFeature {
  return withFeatureCode(
    base,
    FEATURE_IMPLEMENTATIONS.groupedHeader,
    groupedHeader
  );
}

/**
 * The Columns menu: show, hide, reorder, pin, rename and auto-size columns.
 *
 * @returns The feature.
 *
 * @public
 */
export function columnMenu(options?: ColumnMenuOptions): AdaptTableFeature {
  return layoutFeature(coreColumnMenu(options));
}

/**
 * Apply the column layout a table is given: the hidden columns, order, pins
 * and widths of `columnLayout` or `defaultColumnLayout`. It draws no control.
 *
 * ```ts
 * import { columnLayout } from "@adapttable/ng-zorro/column-layout";
 *
 * readonly features = [columnLayout()];
 * readonly layout = { hidden: ["notes"], pinned: { name: "start" } };
 * // <adapt-data-table [features]="features" [defaultColumnLayout]="layout" />
 * ```
 *
 * @returns The feature.
 *
 * @public
 */
export function columnLayout(): AdaptTableFeature {
  return layoutFeature(coreFeature("column-layout"));
}

/**
 * Columns resized by dragging their edge.
 *
 * @returns The feature.
 *
 * @public
 */
export function resizableColumns(): AdaptTableFeature {
  return layoutFeature(coreResizableColumns());
}

/**
 * Grouped column headers that collapse to a summary.
 *
 * @returns The feature.
 *
 * @public
 */
export function collapsibleColumnGroups(): AdaptTableFeature {
  return groupedFeature(layoutFeature(coreCollapsibleColumnGroups()));
}

/**
 * Spanning headers over grouped columns. A column with `children` puts one
 * header over its leaves; without this feature the leaves share one flat
 * header row. {@link collapsibleColumnGroups} draws them too.
 *
 * @returns The feature.
 *
 * @public
 */
export function columnGroups(): AdaptTableFeature {
  return groupedFeature(coreColumnGroups());
}

/**
 * The command palette; its `commands` register on the table.
 *
 * @param options - `true`, or {@link CommandPaletteOptions}.
 * @returns The feature.
 *
 * @public
 */
export function commandPalette(
  options: boolean | CommandPaletteOptions = true
): AdaptTableFeature {
  return coreCommandPalette(options);
}

/**
 * Right-click menus on cells, rows and headers; their `items` register on
 * the table.
 *
 * @param options - `true`, or {@link ContextMenuOptions}.
 * @returns The feature.
 *
 * @public
 */
export function contextMenu<TRow>(
  options: boolean | ContextMenuOptions<TRow> = true
): AdaptTableFeature {
  // An Angular feature is row-agnostic; the row type is checked here, at the
  // factory's signature, as grouping() does.
  return layoutFeature(coreContextMenu<TRow>(options) as AdaptTableFeature);
}

/**
 * The side panel docked beside the table; its `panels` register on the
 * table.
 *
 * @param options - See {@link SidePanelOptions}.
 * @returns The feature.
 *
 * @public
 */
export function sidePanel(options: SidePanelOptions): AdaptTableFeature {
  return coreSidePanel(options);
}

/**
 * Actions that run against the selected rows.
 *
 * @param actions - The bulk actions.
 * @returns The feature.
 *
 * @public
 */
export function bulkActions(actions: readonly BulkAction[]): AdaptTableFeature {
  return selectionFeature(coreBulkActions(actions));
}

/**
 * Options for {@link selection}.
 *
 * @public
 */
export interface SelectionFeatureOptions<TRow = unknown> {
  /** The id a row is selected by. Defaults to the row key. */
  readonly getId?: (row: TRow) => string;
  /** Controlled selection. Omit it and the table keeps its own. */
  readonly selectedIds?:
    readonly string[] | Signal<readonly string[] | undefined>;
  /** The table's own selection to start from, when the host holds none. */
  readonly defaultSelectedIds?: readonly string[];
  /** The selection changed. */
  readonly onSelectionChange?: (selectedIds: string[]) => void;
}

/**
 * Let rows be selected, with the selection the host holds or the table's own.
 * Bulk actions select rows too; this carries the selection's options to them.
 *
 * @param options - See {@link SelectionFeatureOptions}.
 * @returns The feature.
 *
 * @public
 */
export function selection<TRow = unknown>(
  options: SelectionFeatureOptions<TRow> = {}
): AdaptTableFeature {
  const { getId, selectedIds, defaultSelectedIds, onSelectionChange } = options;
  return selectionFeature(
    coreSelection<TRow, MaybeSignalOptional<readonly string[]>>({
      ...(getId ? { getId } : {}),
      ...(selectedIds === undefined ? {} : { selectedIds }),
      ...(defaultSelectedIds ? { defaultSelectedIds } : {}),
      ...(onSelectionChange ? { onSelectionChange } : {}),
    })
  );
}

/**
 * A filter control under each column header.
 *
 * @returns The feature.
 *
 * @public
 */
export function headerFilters(
  options?: HeaderFilterOptions
): AdaptTableFeature {
  return filtersFeature(
    withFeatureCode(
      coreHeaderFilters(options),
      FILTER_ENGINE,
      FILTER_ENGINE_IMPL
    )
  );
}

/**
 * Saved, named and restored views.
 *
 * @param options - Where the views are kept.
 * @returns The feature.
 *
 * @public
 */
export function savedViews(
  options: SavedViewsControllerOptions
): AdaptTableFeature {
  return savedViewsCode(coreSavedViews(options));
}

/**
 * A print action that lays the table out for paper.
 *
 * @param onPrint - Runs the print.
 * @param printButton - Draw a toolbar button for it.
 * @returns The feature.
 *
 * @public
 */
export function print(
  onPrint: () => void,
  options: PrintOptions = {}
): AdaptTableFeature {
  return corePrint(onPrint, options);
}

/**
 * The status bar under the table.
 *
 * @returns The feature.
 *
 * @public
 */
export function statusBar(): AdaptTableFeature {
  return withStatusStrip<AdaptTableFeature>(coreStatusBar());
}

/**
 * Undo and redo buttons for edits.
 *
 * @returns The feature.
 *
 * @public
 */
export function undoRedoButtons(): AdaptTableFeature {
  return coreUndoRedoButtons();
}

/**
 * Sorting by more than one column at a time.
 *
 * @returns The feature.
 *
 * @public
 */
export function multiSort(): AdaptTableFeature {
  return coreMultiSort();
}

/**
 * Columns sized to their content.
 *
 * @returns The feature.
 *
 * @public
 */
export function fitColumns(): AdaptTableFeature {
  return layoutFeature(coreFitColumns());
}

/**
 * A checkbox in each column header that selects the column.
 *
 * @returns The feature.
 *
 * @public
 */
export function columnSelectionCheckbox(): AdaptTableFeature {
  return coreColumnSelectionCheckbox();
}
