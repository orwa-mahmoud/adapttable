/**
 * The render-time contract shared by every adapter's table/card renderer.
 *
 * Each adapter renders its own markup (MUI `<Table>`, Chakra `<Table>`, plain
 * `<table>`, …) but consumes the same headless inputs: the resolved table
 * model, the visible rows, row-action wiring, virtualization padding, and the
 * column sticky/resize layout. Extracting it here keeps those adapters from
 * re-declaring the identical prop list (and keeps them in lockstep).
 *
 * Adapters extend this with their own kit-specific extras (size tokens,
 * colour scheme, className slots).
 *
 * @typeParam TRow - The row type.
 */

import {
  type CellSpanAppearance,
  type ColumnGroupRecord,
  type ConfirmHandler,
  type ExtraRow,
  type FilterDef,
  type FilterTypeRegistry,
  type GetCellSpan,
  type GroupByInput,
  type GroupedFlatEntry,
  type GroupingPanelState,
  type RowAction,
  type RowActionsLayout,
  type RowActionsRenderer,
  type RowHeight,
  type RowStyle,
  type TableLabels,
  type TreeEntry,
  type VirtualTableRow,
} from "@adapttable/core";
import {
  type AssemblyFns,
  type BodyCell,
  chromeRenderModel,
  SummaryCellsCache,
} from "@adapttable/core/binding";
import { type ComponentType, type ReactNode, useMemo, useState } from "react";

import type { ColumnDef } from "./columnDef";
import type { PinOffset } from "./columns/useColumnLayout";
import type { EditableCellEditing } from "./editing/editableCellController";
import type { GridFocusState } from "./focus/useGridFocus";
import type { GroupCollapseState } from "./grouping/useGroupCollapse";
import type {
  KitDesktopCellProps,
  KitDesktopRowProps,
} from "./kit/desktopTable";
import { paintCells } from "./paintText";
import type { ReactMobileCardRenderer } from "./rows/mobileCard";
import type { RowPinningState } from "./rows/rowPinning";
import type { RowReorderState } from "./rows/rowReorder";
import type { RowExpansionState } from "./rows/useRowExpansion";
import type { SelectionState } from "./selection/useSelection";
import type { TreeExpansionState } from "./tree/useTreeExpansion";
import type { UseDataTableResult } from "./useDataTable/useDataTable";
import type { RowPairMeasurer } from "./virtual/measureRowPair";
import type { ColumnWindow } from "./virtual/useColumnWindow";

export type {
  GetCellSpan,
  GroupByInput,
  GroupCollapseState,
  RowAction,
  RowActionsLayout,
  RowActionsRenderer,
  RowExpansionState,
  TreeExpansionState,
};

/**
 * Everything a kit's desktop table and mobile cards both receive. The render
 * model resolves it once, so the two layouts cannot disagree.
 *
 * @public
 */
export interface SharedTableRenderProps<TRow> {
  /** Injected assembly heavies — present when optional features compose them. */
  assembly?: Partial<AssemblyFns<TRow>>;
  /** The resolved table model from `useDataTable`. */
  table: UseDataTableResult<TRow>;
  /** The rows to render for the current page/window. */
  rows: readonly TRow[];
  /**
   * Cell-navigation getters, from the shell. Inert unless `cellNavigation` is
   * set, so a renderer spreads them unconditionally.
   */
  gridFocus?: GridFocusState;
  /** Per-row actions rendered in a trailing actions column. */
  rowActions?: RowAction<TRow>[];
  /** How those actions render. Omit / `"buttons"` is the horizontal strip. */
  rowActionsLayout?: RowActionsLayout;
  /**
   * Replace the trailing actions cell. Wins over
   * {@link SharedTableRenderProps.rowActionsLayout}.
   */
  renderRowActions?: RowActionsRenderer<TRow>;
  /** Confirmation handler used before destructive row actions run. */
  confirm: ConfirmHandler;
  /** Stable row identity used for keys and selection. */
  getRowId: (row: TRow) => string;
  /** Hover-prefetch callback fired on desktop row mouse-enter. */
  prefetch?: (row: TRow) => void;
  /** Row activation handler — see `ComposedTableProps.onRowClick`. */
  onRowClick?: (row: TRow) => void;
  /** Conditional per-row class — see `ComposedTableProps.rowClassName`. */
  rowClassName?: (row: TRow, index: number) => string | undefined;
  /**
   * Mark cells a patch just changed — `data-flash` on the cell. Omit and
   * nothing is marked. See `useChangedCellFlash` from `@adapttable/react/stream`.
   */
  isCellFlashing?: (rowId: string, columnKey: string) => boolean;
  /** When true, group headers render a collapse toggle. */
  collapsibleColumnGroups?: boolean;
  /** Collapsed column-group ids from the layout. */
  collapsedColumnGroups?: readonly string[];
  /** Tree groups for the declared columns — collapse options, header align. */
  columnGroups?: ReadonlyMap<string, ColumnGroupRecord<TRow>>;
  /** Toggle one column group. No-op unless collapse is armed. */
  onToggleColumnGroup?: (id: string) => void;
  /** Commit a user-provided display name from kit-owned header controls. */
  onRenameColumn?: (key: string, name: string) => void;
  /** Conditional per-row style — see `ComposedTableProps.rowStyle`. */
  rowStyle?: RowStyle<TRow>;
  /** Per-row height — see `ComposedTableProps.rowHeight`. */
  rowHeight?: RowHeight<TRow>;
  /** Detail-panel renderer — see `ComposedTableProps.renderRowDetail`. */
  renderRowDetail?: (row: TRow) => ReactNode;
  /** Custom mobile-card body — see `ComposedTableProps.renderCard`. */
  renderCard?: ReactMobileCardRenderer<TRow>;
  /** Footer summary builder — see `ComposedTableProps.summaryRow`. */
  summaryRow?: (rows: readonly TRow[]) => Partial<Record<string, ReactNode>>;
  /**
   * Row-reorder bundle — present iff the host passed `onRowReorder` and
   * grouping/tree are off. Omit it and no handle renders.
   */
  rowReorder?: RowReorderState<TRow>;
  /**
   * Dataset offset of the first rendered row (page start). Zero when the
   * source is not paged. Added to each row's local index so the host hears
   * dataset-relative `from` / `to`.
   */
  windowStart?: number;
  /**
   * Rows in the whole dataset, for the card list's `aria-setsize`. A card list
   * is a real `<ul>`, so a windowed one states its size per item rather than
   * through the table's `aria-rowcount`.
   */
  cardSetSize?: number;
  /** Whether the injected reorder column is start-pinned. */
  reorderPinned?: boolean;
  /**
   * Top-pinned rows, already removed from {@link SharedTableRenderProps.rows}
   * / the virtual window. Render in a sticky section above the scroll body.
   */
  pinnedTopRows?: readonly TRow[];
  /**
   * Bottom-pinned rows, already removed from the scroll body. Render in a
   * sticky section below it.
   */
  pinnedBottomRows?: readonly TRow[];
  /** Host-owned summary rows stuck above the scroll window. */
  pinnedSummaryTop?: readonly TRow[];
  /** Host-owned summary rows stuck below the scroll window. */
  pinnedSummaryBottom?: readonly TRow[];
  /** Headless pin state — actions live on `rowActions`; this is the lists. */
  rowPinning?: RowPinningState<TRow>;
  /**
   * Per-cell span. When set (or a column declares `colSpan`/`rowSpan`),
   * {@link TableRenderModel.cellsByRow} omits covered cells.
   */
  getCellSpan?: GetCellSpan<TRow>;
  /**
   * How a spanned cell is painted. Omit / `"merged"` is the spreadsheet look.
   * `"plain"` is geometry only.
   */
  cellSpanAppearance?: CellSpanAppearance;
  /** Host-injected separator / full-width slots. */
  extraRows?: readonly ExtraRow[];
  /** Expansion state, present when `renderRowDetail` is set. */
  expansion?: RowExpansionState;
  /**
   * Inline cell-editing bundle — present iff the host passed `onCellEdit`.
   * Omit it and every cell stays plain display (package DNA: opt-in).
   */
  editing?: EditableCellEditing<TRow>;
  /**
   * Tree bundle — present iff the host declared a hierarchy. Adapters render
   * `tree.entries` in place of plain rows and put a `TreeToggle` plus
   * `treeIndentStyle` in the `tree.columnKey` cell.
   */
  tree?: {
    entries: readonly TreeEntry<TRow>[];
    expansion: TreeExpansionState;
    columnKey?: string;
    /** Nodes fetching their children right now (`onLoadChildren`). */
    loadingIds?: ReadonlySet<string>;
    /** Nodes whose last fetch rejected — closed, and clickable again. */
    failedIds?: ReadonlySet<string>;
  };
  /**
   * Row-grouping bundle — present iff chrome armed grouping. Adapters that
   * do not yet render group headers may ignore it; leaf `rows` stay valid.
   */
  grouping?: {
    /** The grouping keys in order — one for a flat group, more for nested. */
    groupBy: readonly string[];
    collapsed: GroupCollapseState;
    entries: readonly GroupedFlatEntry<TRow>[];
    setGroupBy: (key: GroupByInput) => void;
    /** Open every group. */
    expandAll: () => void;
    /** Close every group, at every level. */
    collapseAll: () => void;
    /** Show the tree down to `depth` and no further. */
    collapseToDepth: (depth: number) => void;
    /** Reveal the next page of groups, or of one group's rows. */
    showMore: (entry: { scope: "groups" | "rows"; groupKey?: string }) => void;
  };
  /** Header drag wiring published only by the optional grouping panel. */
  groupingPanel?: GroupingPanelState;
  /** Prepared entries for direct rows or the current virtual window. */
  rowEntries?: readonly VirtualTableRow<TRow>[];
  /** Whether row or card positions come from a virtual window. */
  rowWindowed?: boolean;
  /** Spacer height above the virtual window. */
  paddingTop?: number;
  /** Spacer height below the virtual window. */
  paddingBottom?: number;
  /**
   * The place of the first grouped or tree entry given, among all of them,
   * when the virtual window cut them.
   */
  firstEntry?: number;
  /** Ref callback that lets the virtualizer measure a row element. */
  measureElement?: (element: Element | null) => void;
  /**
   * Measure a row together with its open detail panel — used instead of
   * `measureElement` when the table can expand rows, since the two are
   * separate elements and the pair is what the window has to size.
   */
  measureRowPair?: RowPairMeasurer;
  /**
   * The windowed columns, when the table windows its horizontal axis. The
   * render model swaps them in, so adapters map over `model.columns` exactly
   * as before and render the two spacer cells `columnSpacers` describes.
   */
  columnWindow?: ColumnWindow<TRow>;
  /**
   * Whether the table fits its container rather than overflowing it. Adapters
   * spread `fittedTableStyle(fitColumns)` onto their `<table>`: percentage
   * widths only mean anything under a fixed table layout.
   */
  fitColumns?: boolean;
  /**
   * There are no rows and the header stays for the filters in it: the table
   * draws neither extra rows nor column totals, which belong to the rows.
   */
  emptyUnderHeader?: boolean;
  /**
   * Placeholder rows to draw in the table's own columns: the header stays for
   * the filters in it while the rows are on their way.
   */
  loadingRows?: (table: {
    /** The kit's row and cell. */
    readonly Row: ComponentType<KitDesktopRowProps>;
    readonly Cell: ComponentType<KitDesktopCellProps>;
    /** The columns on screen. */
    readonly columns: readonly ColumnDef<TRow>[];
    /** How many cells of the table's own stand before them. */
    readonly leading: number;
    /** The space of the columns outside a column window. */
    readonly spacers:
      { readonly start: number; readonly end: number } | undefined;
    /** Whether an actions cell ends the row. */
    readonly actions: boolean;
  }) => ReactNode;
  /**
   * Compact per-column filter row under the header. Desktop only.
   * Driven by `filterDefs` and the source extra bag.
   */
  headerFilters?: boolean;
  /**
   * Close a header-filter overlay after a finished single-control write.
   * Default off — see `ComposedTableProps.closeHeaderFilterOnSelect`.
   */
  closeHeaderFilterOnSelect?: boolean;
  /** Declarative filter defs the header row matches to columns. */
  filterDefs?: readonly FilterDef<TRow>[];
  /** Type registry the header row and custom widgets read. */
  filterRegistry?: FilterTypeRegistry;
  /** Whether the header sticks to the top of the scroll box. */
  stickyHeader?: boolean;
  /** Offset (px) applied to the sticky header top. */
  stickyTop?: number;
  /** Resolve a pinned column's side + inset (px), or `undefined` if unpinned. */
  pinOffset?: (key: string) => PinOffset | undefined;
  /** Optional max height (px) that turns the table into a scroll box. */
  maxHeight?: number;
  /**
   * Attach to the `maxHeight` scroll box so an element-mode virtual window
   * tracks the box's scrolling (from `useVirtualChromeBodyData`).
   */
  virtualScrollRef?: (node: HTMLElement | null) => void;
  /** Commit a new width (px) for a resizable column. */
  setWidth?: (key: string, width: number) => void;
  /**
   * Says a sentence in the table's status region, such as the width the arrow
   * keys gave a column. Present when columns resize.
   */
  announce?: (message: string) => void;
  /** Current per-column widths (px), keyed by column key. */
  columnWidths?: Readonly<Record<string, number>>;
  /** Accessible label for a column-resize handle. */
  resizeLabel?: string;
}

/**
 * The shared prelude every table/card renderer derives before rendering.
 *
 * @public
 */
export interface TableRenderModel<TRow> {
  /** Visible columns, in order. */
  columns: readonly ColumnDef<TRow>[];
  /** Selection state for the rendered rows. */
  selection: SelectionState | null;
  /** Resolved labels, every key filled. */
  labels: Required<TableLabels>;
  /** Whether a trailing actions column/section renders. */
  showActions: boolean;
  /** Whether the leading reorder column renders. */
  showReorder: boolean;
  /**
   * Leading control cells before data: expansion + reorder + selection.
   * Group headers and summaries use this so their colSpans stay aligned.
   */
  leadingCells: number;
  /** Materialised row entries (virtual window or the full set). */
  entries: readonly VirtualTableRow<TRow>[];
  /** Spacer/detail colSpan: expansion + reorder + selection + data + actions. */
  columnSpan: number;
  /**
   * Widths of the spacer cells holding open the columns outside the window,
   * or `undefined` when every column is rendered. A row renders one before its
   * cells and one after them.
   */
  columnSpacers?: { start: number; end: number };
  /**
   * Per-row body cells. Kits map this instead of `columns` so a span is
   * one `<td>` and covered neighbours are already gone.
   */
  cellsByRow: ReadonlyMap<string, readonly BodyCell<TRow>[]>;
  /**
   * Table-slot indexes a continuing row span already owns on extras in
   * front of this person (`beforeRowId`). Extra rows omit a `<td>` there.
   */
  extraCoveredSlots: ReadonlyMap<string, ReadonlySet<number>>;
}

/**
 * Derive the shared render prelude from {@link SharedTableRenderProps} —
 * extracted so each adapter's renderer doesn't repeat the identical block
 * (and trip the duplication gate).
 *
 * @typeParam TRow - The row type.
 *
 * @public
 */
export function tableRenderModel<TRow>(
  props: Pick<
    SharedTableRenderProps<TRow>,
    | "rows"
    | "rowActions"
    | "getRowId"
    | "rowEntries"
    | "renderRowDetail"
    | "expansion"
    | "columnWindow"
    | "editing"
    | "rowReorder"
    | "pinnedTopRows"
    | "pinnedBottomRows"
    | "pinnedSummaryTop"
    | "pinnedSummaryBottom"
    | "getCellSpan"
    | "pinOffset"
    | "tree"
    | "grouping"
    | "extraRows"
    | "assembly"
  > & {
    readonly table: Pick<
      UseDataTableResult<TRow>,
      "columns" | "labels" | "selection"
    >;
  }
): TableRenderModel<TRow> {
  return chromeRenderModel(props);
}

/**
 * Memoised `summaryRow` aggregation: runs again when the rendered rows or the
 * builder change, never on the table's own re-renders (a search keystroke, a
 * checkbox toggle). A builder may read the host's state, so an inline one runs
 * once for each host render; a host with many rows keeps it with `useCallback`.
 *
 * @typeParam TRow - The row type.
 * @param summaryRow - The caller's summary builder, or `undefined` when off.
 * @param rows - The rows the summary describes.
 * @returns The aggregate cells, or `undefined` when no builder is set.
 *
 * @public
 */
export function useSummaryCells<TRow>(
  summaryRow:
    ((rows: readonly TRow[]) => Partial<Record<string, ReactNode>>) | undefined,
  rows: readonly TRow[]
): Partial<Record<string, ReactNode>> | undefined {
  const [cache] = useState(
    () => new SummaryCellsCache<Partial<Record<string, ReactNode>>>()
  );
  const cells = cache.read(summaryRow, rows);
  return useMemo(() => paintCells(cells), [cells]);
}
