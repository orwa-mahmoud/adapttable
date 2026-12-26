/**
 * Lean desktop-assembly helpers — no optional feature modules.
 *
 * Small functions live here in full. Heavy implementations (cell-span math,
 * extra-row splicing, column-resize drag) are injected through
 * {@link resolveAssembly} when the owning feature is composed. Summary
 * aggregates and browser measurement stay out of this bag: the row, header
 * and sticky builders call these seams, and they do not import the
 * incremental engine or the viewport measurer.
 */

import type { PinOffset } from "../columns/columnLayoutModel";
import type {
  ColumnResizeHandleOptions,
  ColumnResizeHandleProps,
} from "../columns/columnResize";
import type {
  GroupedHeaderAlign,
  HeaderGroupCell,
  HtmlGroupedHeaderCell,
} from "../columns/headerGroups";
import type { ColumnMetadata } from "../contracts/columns";
import type { DisplayValue } from "../display";
import type { FilterDef } from "../filters/filterDefs";
import type { BodyCell, GetCellSpan } from "../rows/cellSpan";
import type { ExtraEntry, ExtraRow } from "../rows/extraRows";
import type { RowPinSide } from "../rows/rowPinModel";
import type { RowStyle } from "../rows/rowStyle";
import type { CssProperties } from "../style/cssProperties";
import { devWarn } from "../utils/devWarn";

export { bodyRowEntries } from "../rows/bodyRowEntries";
export {
  bodyCellsHaveRowSpan,
  cellsForRow,
  extraHostFillStyle,
  pinnedRowCellStyle,
  pinnedRowSticky,
  resolveRowStyle,
  rowEditingSignature,
  rowIsDirty,
  rowPinSignature,
  rowSpanSignature,
  rowStyleSignature,
} from "../rows/rowPresentation";

/** Width (px) reserved for the leading reorder column. */
export const REORDER_COLUMN_WIDTH = 64;

const LIFTED_OPACITY = 0.45;

/**
 * Overridable heavies. Lean defaults keep optional modules out of the graph.
 *
 * @public
 */
export interface AssemblyFns<TRow = unknown> {
  /** Build per-row body cells, optionally merging spans. */
  buildBodyCells: (options: {
    rows: readonly TRow[];
    columns: readonly ColumnMetadata<TRow>[];
    getRowId: (row: TRow) => string;
    getCellSpan?: GetCellSpan<TRow>;
    firstRowIndex?: number;
    pinOffset?: (key: string) => PinOffset | undefined;
    windowKeys?: ReadonlySet<string>;
  }) => ReadonlyMap<string, readonly BodyCell<TRow>[]>;
  /** Insert full-width extra rows into a flat entry list. */
  insertExtraRows: <T extends { key: string }>(
    entries: readonly T[],
    extraRows: readonly ExtraRow[] | undefined,
    dataKey: (entry: T) => string | undefined
  ) => readonly (T | ExtraEntry)[];
  /** Insert extra rows immediately before matching data rows. */
  insertExtrasBeforeRows: (
    rows: readonly TRow[],
    extraRows: readonly ExtraRow[] | undefined,
    getRowId: (row: TRow) => string
  ) => readonly ({ key: string; row: TRow } | ExtraEntry)[];
  /** Background fill for a host row hosting an extra separator. */
  extraHostFillStyle: (
    extraKey: string,
    extraRows: readonly ExtraRow[] | undefined,
    rows: readonly TRow[],
    getRowId: (row: TRow) => string,
    rowStyle: RowStyle<TRow> | undefined
  ) => CssProperties | undefined;
  /** Inflate row spans where extra rows cover body cells. */
  inflateBodyCellRowSpans: (
    cellsByRow: ReadonlyMap<string, readonly BodyCell<TRow>[]>,
    visualIds: readonly string[],
    extraRows: readonly ExtraRow[] | undefined
  ) => ReadonlyMap<string, readonly BodyCell<TRow>[]>;
  /** Table slots an extra row covers in a grouped layout. */
  extraCoveredTableSlots: (
    beforeRowId: string,
    options: {
      visualIds: readonly string[];
      cellsByRow: ReadonlyMap<
        string,
        readonly { columnIndex: number; colSpan: number; rowSpan: number }[]
      >;
      extraRows?: readonly ExtraRow[];
      leadingCells: number;
    }
  ) => ReadonlySet<number>;
  /** Props for a column resize handle, when resizing is enabled. */
  columnResizeHandleProps: (
    key: string,
    setWidth: (key: string, width: number) => void,
    label: string,
    options?: ColumnResizeHandleOptions
  ) => ColumnResizeHandleProps | undefined;
  /**
   * The spanning header rows for grouped columns, or `null` for one flat
   * header row. Supplied by the `columnGroups` feature.
   */
  groupedHeaderPlan: (
    columns: readonly ColumnMetadata<TRow>[],
    collapsedIds?: readonly string[],
    collapsible?: boolean,
    groups?: ReadonlyMap<string, { readonly align?: GroupedHeaderAlign }>
  ) => HtmlGroupedHeaderCell[][] | null;
  /**
   * The group rows above the leaf headers, for a kit that builds its own
   * nested header (antd's grouped columns), or `null` for none. Supplied by
   * the `columnGroups` feature.
   */
  groupedHeaderRows: (
    columns: readonly ColumnMetadata<TRow>[],
    collapsedIds?: readonly string[],
    collapsible?: boolean,
    groups?: ReadonlyMap<string, { readonly align?: GroupedHeaderAlign }>
  ) => HeaderGroupCell[][] | null;
}

function leanBuildBodyCells<TRow>(options: {
  rows: readonly TRow[];
  columns: readonly ColumnMetadata<TRow>[];
  getRowId: (row: TRow) => string;
  windowKeys?: ReadonlySet<string>;
}): ReadonlyMap<string, readonly BodyCell<TRow>[]> {
  // Without spans every row has the same cells, so every row shares one
  // frozen list rather than building its own.
  const cells: readonly BodyCell<TRow>[] = Object.freeze(
    options.columns.flatMap((column, columnIndex) =>
      options.windowKeys && !options.windowKeys.has(column.key)
        ? []
        : [Object.freeze({ column, columnIndex, colSpan: 1, rowSpan: 1 })]
    )
  );
  const result = new Map<string, readonly BodyCell<TRow>[]>();
  for (const row of options.rows) result.set(options.getRowId(row), cells);
  return result;
}

function leanInsertExtraRows<T extends { key: string }>(
  entries: readonly T[]
): readonly T[] {
  return entries;
}

function leanInsertExtrasBeforeRows<TRow>(
  rows: readonly TRow[],
  _extraRows: readonly ExtraRow[] | undefined,
  getRowId: (row: TRow) => string
): readonly { key: string; row: TRow }[] {
  return rows.map((row) => ({ key: getRowId(row), row }));
}

function leanInflateBodyCellRowSpans<TRow>(
  cellsByRow: ReadonlyMap<string, readonly BodyCell<TRow>[]>
): ReadonlyMap<string, readonly BodyCell<TRow>[]> {
  return cellsByRow;
}

function leanExtraCoveredTableSlots(): ReadonlySet<number> {
  return new Set();
}

function leanExtraHostFillStyle(): undefined {
  return undefined;
}

function leanColumnResizeHandleProps(): undefined {
  return undefined;
}

/** Shown when a table declares column groups without the feature that draws them. */
export const COLUMN_GROUPS_NEED_FEATURE =
  "column groups render as flat headers until the table composes columnGroups().";

function leanGroupedHeaderPlan<TRow>(
  columns: readonly ColumnMetadata<TRow>[],
  _collapsedIds?: readonly string[],
  _collapsible?: boolean,
  groups?: ReadonlyMap<string, unknown>
): null {
  if (
    (groups !== undefined && groups.size > 0) ||
    columns.some(
      (column) => column.group !== undefined && column.group.length > 0
    )
  ) {
    devWarn(COLUMN_GROUPS_NEED_FEATURE);
  }
  return null;
}

/** Lean defaults — identity / 1×1 / no-op. */
export const LEAN_ASSEMBLY: AssemblyFns = {
  buildBodyCells: leanBuildBodyCells,
  insertExtraRows: leanInsertExtraRows,
  insertExtrasBeforeRows: leanInsertExtrasBeforeRows,
  extraHostFillStyle: leanExtraHostFillStyle,
  inflateBodyCellRowSpans: leanInflateBodyCellRowSpans,
  extraCoveredTableSlots: leanExtraCoveredTableSlots,
  columnResizeHandleProps: leanColumnResizeHandleProps,
  groupedHeaderPlan: leanGroupedHeaderPlan,
  groupedHeaderRows: leanGroupedHeaderPlan,
};

/**
 * Merge a feature-supplied bag onto the lean defaults.
 *
 * @public
 */
export function resolveAssembly<TRow>(
  partial?: Partial<AssemblyFns<TRow>>
): AssemblyFns<TRow> {
  return { ...LEAN_ASSEMBLY, ...partial } as AssemblyFns<TRow>;
}

/** The definition that drives a column's header filter, if any. */
export function filterDefForColumn<TRow>(
  defs: readonly FilterDef<TRow>[],
  key: string
): FilterDef<TRow> | undefined {
  return defs.find(
    (def) => def.external !== true && (def.column ?? def.key) === key
  );
}

/** Accessible name for a column-selection checkbox. */
export function columnSelectLabel(
  label: string | undefined,
  column: { header?: DisplayValue; key: string }
): string {
  const name = typeof column.header === "string" ? column.header : column.key;
  return `${label ?? "Select column"}: ${name}`;
}

/** Memo digest for flashing cells on one row. */
export function rowFlashSignature(
  isCellFlashing: ((rowId: string, columnKey: string) => boolean) | undefined,
  rowId: string,
  columns: readonly { readonly key: string }[]
): string {
  if (!isCellFlashing) return "";
  const keys: string[] = [];
  for (const column of columns) {
    if (isCellFlashing(rowId, column.key)) keys.push(column.key);
  }
  return keys.join(",");
}

/** Part name for a pinned row, or `undefined` when the row is not pinned. */
export function pinnedRowPart(
  side: RowPinSide | undefined
): "pinned-top" | "pinned-bottom" | undefined {
  if (side === "top") return "pinned-top";
  if (side === "bottom") return "pinned-bottom";
  return undefined;
}

/**
 * Drop-edge paint for a row being reordered. It holds only what it paints, so
 * spreading it keeps the row's own shadow and opacity.
 */
export function rowReorderDropStyle(
  attrs:
    | {
        "data-dragging"?: "";
        "data-drop"?: "before" | "inside" | "after";
      }
    | undefined
): CssProperties {
  if (attrs === undefined) return {};
  const edge = attrs["data-drop"];
  const offset = edge === "before" ? "2px" : "-2px";
  let boxShadow: string | undefined;
  if (edge === "inside") boxShadow = "inset 0 0 0 2px currentColor";
  else if (edge) boxShadow = `inset 0 ${offset} 0 0 currentColor`;
  return {
    ...(attrs["data-dragging"] === "" ? { opacity: LIFTED_OPACITY } : {}),
    ...(boxShadow === undefined ? {} : { boxShadow }),
  };
}

/**
 * The same edge for each cell of the row. A cell with a background of its own
 * covers what its row paints.
 */
export function rowReorderDropCellStyle(
  edge: "before" | "inside" | "after" | undefined
): CssProperties | undefined {
  if (edge === undefined) return undefined;
  const above = "inset 0 2px 0 0 currentColor";
  const below = "inset 0 -2px 0 0 currentColor";
  if (edge === "inside") return { boxShadow: `${above}, ${below}` };
  return { boxShadow: edge === "before" ? above : below };
}

export { rowReorderSignature } from "../rows/rowReorderModel";
