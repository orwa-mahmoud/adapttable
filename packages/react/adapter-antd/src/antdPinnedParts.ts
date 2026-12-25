/** The rows a table keeps apart: the reader's pins and the host's totals. */
import {
  partitionPinnedRows,
  type RowPinningState,
} from "@adapttable/react/adapter";

/** A table's rows, the pinned ones and the totals each on their own. */
export interface AntdPinnedParts<TRow> {
  /** The rows between the pinned ones. */
  readonly scrollRows: readonly TRow[];
  readonly pinnedTopRows: readonly TRow[];
  readonly pinnedBottomRows: readonly TRow[];
  readonly pinnedSummaryTop: readonly TRow[];
  readonly pinnedSummaryBottom: readonly TRow[];
}

/**
 * Take the pinned rows out of the rows that scroll.
 *
 * @param nested - Whether groups or a tree order the rows, which pins leave
 *   where they are.
 * @param rowPinning - The reader's pins.
 * @param rows - The source's rows.
 * @param getRowId - A row's id.
 * @param pinnedRows - The host's totals above and below the rows.
 * @returns The rows, apart.
 */
export function antdPinnedParts<TRow>(
  nested: boolean,
  rowPinning: RowPinningState<TRow> | undefined,
  rows: readonly TRow[],
  getRowId: (row: TRow) => string,
  pinnedRows: { top?: readonly TRow[]; bottom?: readonly TRow[] } | undefined
): AntdPinnedParts<TRow> {
  const parts =
    nested || !rowPinning
      ? { top: [], scroll: rows, bottom: [] }
      : partitionPinnedRows(rows, rowPinning.state, getRowId);
  return {
    scrollRows: parts.scroll,
    pinnedTopRows: parts.top,
    pinnedBottomRows: parts.bottom,
    pinnedSummaryTop: pinnedRows?.top ?? [],
    pinnedSummaryBottom: pinnedRows?.bottom ?? [],
  };
}
