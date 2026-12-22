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
import { rowPositions } from "./rowPositions";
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
  const index = rowPositions(rows, getRowId).find(extra.beforeRowId);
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

/** The digest of each cell list that rows share; only a frozen one is shared. */
const sharedSignatures = /* @__PURE__ */ new WeakMap<object, string>();

function spanText<TRow>(cells: readonly BodyCell<TRow>[]): string {
  return cells
    .map((cell) => `${cell.column.key}:${cell.colSpan}x${cell.rowSpan}`)
    .join(",");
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
  // Rows without spans share one frozen list, so its text is built once. A
  // table with spans gives each row a list of its own.
  if (!Object.isFrozen(cells)) return spanText(cells);
  const kept = sharedSignatures.get(cells);
  if (kept !== undefined) return kept;
  const text = spanText(cells);
  sharedSignatures.set(cells, text);
  return text;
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
  const pinned = new Map<string, TRow>();
  const scroll: TRow[] = [];
  for (const row of rows) {
    const id = getRowId(row);
    if (!topSet.has(id) && !bottomSet.has(id)) scroll.push(row);
    else if (!pinned.has(id)) pinned.set(id, row);
  }
  const held = (ids: readonly string[]): TRow[] =>
    ids.flatMap((id) => {
      const row = pinned.get(id);
      return row === undefined ? [] : [row];
    });
  return { top: held(state.top), scroll, bottom: held(state.bottom) };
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
