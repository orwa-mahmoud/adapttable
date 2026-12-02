import { PIN_Z } from "../columns/columnLayoutModel";
import type { CssProperties } from "../contracts/cssProperties";
import type { BodyCell } from "./cellSpan";
import type { ExtraRow } from "./extraRows";
import type { EditableCellEditing } from "./rowEditingDigest";
import {
  type RowPinLookup,
  type RowPinSide,
  type RowPinState,
} from "./rowPinModel";
import type { RowHeight, RowStyle } from "./rowStyle";

/**
 * Resolve `rowHeight` for one row.
 *
 * @public
 */
export function resolveRowHeight<TRow>(
  rowHeight: RowHeight<TRow> | undefined,
  row: TRow,
  index: number
): number | undefined {
  if (rowHeight === undefined) return undefined;
  return typeof rowHeight === "number" ? rowHeight : rowHeight(row, index);
}

/**
 * Merge `rowStyle` with an explicit height.
 *
 * @public
 */
export function resolveRowStyle<TRow>(
  rowStyle: RowStyle<TRow> | undefined,
  rowHeight: RowHeight<TRow> | undefined,
  row: TRow,
  index: number
): CssProperties | undefined {
  const style = rowStyle?.(row, index);
  const height = resolveRowHeight(rowHeight, row, index);
  if (style === undefined && height === undefined) return undefined;
  if (height === undefined) return style;
  return { ...style, height };
}

/**
 * Stable compare key for a memoized row's resolved style.
 *
 * @public
 */
export function rowStyleSignature(style: CssProperties | undefined): string {
  if (style === undefined) return "";
  return JSON.stringify(style);
}

/**
 * Virtualizer estimate from a constant or per-row height.
 *
 * @public
 */
export function estimateFromRowHeight<TRow>(
  rowHeight: RowHeight<TRow> | undefined,
  fallback: number,
  rowAt: (index: number) => { row: TRow; index: number } | undefined
): (index: number) => number {
  if (rowHeight === undefined) return () => fallback;
  if (typeof rowHeight === "number") return () => rowHeight;
  return (index: number) => {
    const found = rowAt(index);
    if (!found) return fallback;
    return rowHeight(found.row, found.index);
  };
}

/** Each row array's first position for every key, for the key function read with. */
const firstPositions = /* @__PURE__ */ new WeakMap<
  readonly unknown[],
  {
    readonly getRowId: (row: never) => string;
    readonly byKey: ReadonlyMap<string, number>;
  }
>();

/**
 * Where each key first appears in `rows`, built once per array and key
 * function, so every extra row of a render reads it instead of scanning.
 */
function firstPositionsByKey<TRow>(
  rows: readonly TRow[],
  getRowId: (row: TRow) => string
): ReadonlyMap<string, number> {
  const cached = firstPositions.get(rows);
  if (cached?.getRowId === getRowId) return cached.byKey;
  const byKey = new Map<string, number>();
  rows.forEach((row, index) => {
    const key = getRowId(row);
    if (!byKey.has(key)) byKey.set(key, index);
  });
  firstPositions.set(rows, { getRowId, byKey });
  return byKey;
}

/**
 * The host row's background fill for an injected extra row.
 *
 * @public
 */
export function extraHostFillStyle<TRow>(
  extraKey: string,
  extraRows: readonly ExtraRow[] | undefined,
  rows: readonly TRow[],
  getRowId: (row: TRow) => string,
  rowStyle: RowStyle<TRow> | undefined
): CssProperties | undefined {
  const extra = extraRows?.find((item) => item.key === extraKey);
  if (!extra?.beforeRowId) return undefined;
  const index = firstPositionsByKey(rows, getRowId).get(extra.beforeRowId);
  if (index === undefined) return undefined;
  const visual = resolveRowStyle(rowStyle, undefined, rows[index]!, index);
  if (!visual) return undefined;
  const fill: CssProperties = {};
  if (visual.backgroundColor !== undefined) {
    fill.backgroundColor = visual.backgroundColor;
  }
  if (visual.background !== undefined) fill.background = visual.background;
  return Object.keys(fill).length > 0 ? fill : undefined;
}

/**
 * True when any origin cell is taller than one row.
 *
 * @public
 */
export function bodyCellsHaveRowSpan(
  cellsByRow: ReadonlyMap<string, readonly { rowSpan: number }[]>
): boolean {
  let previous: readonly { rowSpan: number }[] | undefined;
  for (const cells of cellsByRow.values()) {
    if (cells === previous) continue;
    for (const cell of cells) {
      if (cell.rowSpan > 1) return true;
    }
    previous = cells;
  }
  return false;
}

/**
 * Memo digest so a virtualized row repaints when its spans change.
 *
 * @public
 */
export function rowSpanSignature<TRow>(
  cells: readonly BodyCell<TRow>[] | undefined
): string {
  if (!cells || cells.length === 0) return "";
  return cells
    .map((cell) => `${cell.column.key}:${cell.colSpan}x${cell.rowSpan}`)
    .join(",");
}

/**
 * Look up a row's cells; empty when the row is unknown.
 *
 * @public
 */
export function cellsForRow<TRow>(
  cellsByRow: ReadonlyMap<string, readonly BodyCell<TRow>[]> | undefined,
  rowKey: string
): readonly BodyCell<TRow>[] {
  return cellsByRow?.get(rowKey) ?? [];
}

/**
 * Sticky style for a pinned row section.
 *
 * @public
 */
export function pinnedRowStickyStyle(
  side: RowPinSide,
  headerOffsetPx: number
): { position: "sticky"; top?: number; bottom?: number; zIndex: number } {
  if (side === "top") {
    return {
      position: "sticky",
      top: headerOffsetPx,
      zIndex: PIN_Z.rowPinned,
    };
  }
  return {
    position: "sticky",
    bottom: 0,
    zIndex: PIN_Z.rowPinned,
  };
}

/**
 * Sticky style when row pinning is enabled.
 *
 * @public
 */
export function pinnedRowSticky(
  side: RowPinSide | undefined,
  sticky: boolean,
  headerOffsetPx: number
): ReturnType<typeof pinnedRowStickyStyle> | undefined {
  if (!sticky || !side) return undefined;
  const offset = side === "bottom" ? 0 : headerOffsetPx;
  return pinnedRowStickyStyle(side, offset);
}

/**
 * Sticky inset and stacking for a cell in a pinned row.
 *
 * @public
 */
export function pinnedRowCellStyle(
  side: RowPinSide | undefined,
  headerOffsetPx: number,
  columnPinned: boolean
): {
  position?: "sticky";
  top?: number;
  bottom?: number;
  zIndex?: number;
} {
  if (!side) return {};
  const edge = side === "top" ? { top: headerOffsetPx } : { bottom: 0 };
  return {
    position: "sticky",
    ...edge,
    zIndex: columnPinned ? PIN_Z.rowPinnedColumn : PIN_Z.rowPinned,
  };
}

/**
 * Split rows into top pins, the scroll window, and bottom pins.
 *
 * @public
 */
export function partitionPinnedRows<TRow>(
  rows: readonly TRow[],
  state: RowPinState,
  getRowId: (row: TRow) => string
): { top: TRow[]; scroll: TRow[]; bottom: TRow[] } {
  const topSet = new Set(state.top);
  const bottomSet = new Set(state.bottom);
  const byId = new Map<string, TRow>();
  for (const row of rows) byId.set(getRowId(row), row);
  const top: TRow[] = [];
  for (const id of state.top) {
    const row = byId.get(id);
    if (row !== undefined) top.push(row);
  }
  const bottom: TRow[] = [];
  for (const id of state.bottom) {
    const row = byId.get(id);
    if (row !== undefined) bottom.push(row);
  }
  const scroll: TRow[] = [];
  for (const row of rows) {
    const id = getRowId(row);
    if (!topSet.has(id) && !bottomSet.has(id)) scroll.push(row);
  }
  return { top, scroll, bottom };
}

/**
 * Memo digest for one row's pin state.
 *
 * @public
 */
export function rowPinSignature(
  pinning: RowPinLookup | undefined,
  rowId: string
): string | null {
  if (!pinning) return null;
  return pinning.sideOf(rowId) ?? "";
}

/**
 * Whether any cell in a row has an unsettled change.
 *
 * @public
 */
export function rowIsDirty<TRow>(
  editing: EditableCellEditing<TRow> | undefined,
  rowId: string
): boolean {
  return editing?.dirty?.isRowDirty(rowId) ?? false;
}

/**
 * One row's share of an editing digest: the part's own per-row digest, or —
 * for a part that only digests the whole table — all of it, which redraws
 * more rows than needed but never misses one.
 */
function rowPart(
  part:
    | {
        readonly signature?: string;
        readonly rowSignature?: (rowId: string) => string;
      }
    | undefined,
  rowId: string
): string {
  if (!part) return "";
  return part.rowSignature ? part.rowSignature(rowId) : (part.signature ?? "");
}

/**
 * Memo digest for one row's editing state.
 *
 * @public
 */
export function rowEditingSignature<TRow>(
  editing: EditableCellEditing<TRow> | undefined,
  rowId: string
): string | null {
  if (!editing) return null;
  const { active, draft } = editing.state;
  const marked = editing.validation?.rowHasError(rowId) ?? false;
  const busy = editing.validation?.isValidating(rowId, active?.columnKey ?? "");
  const rowSave = rowPart(editing.saving, rowId);
  const rowMarks = rowPart(editing.dirty, rowId);
  const rowMode = editing.rowEditing;
  const rowDrafts =
    rowMode?.activeRowId === rowId ? (rowMode.signature ?? "") : "";
  const batchRow = rowPart(editing.batch, rowId);
  const live = editing.conflict?.current;
  const contested = editing.conflict?.rowSignature?.(rowId) ?? "";
  const conflictMark =
    live?.rowId === rowId
      ? `conflict:${live.columnKey}:${live.incomingValue}`
      : "";
  if (active?.rowId !== rowId) {
    const base = `${rowSave}${rowMarks}${rowDrafts}${batchRow}${conflictMark}${contested}`;
    return marked ? `invalid${base}` : base;
  }
  const message = editing.validation?.errorFor(rowId, active.columnKey) ?? "";
  return `${active.columnKey}:${draft}:${message}:${busy === true ? "1" : ""}${rowSave}${rowMarks}${rowDrafts}${batchRow}${conflictMark}${contested}`;
}
