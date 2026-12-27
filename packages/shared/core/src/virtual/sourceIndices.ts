/**
 * Where a windowed entry's row sits in the page. A module of its own, because
 * a body reads it whether or not the window's arithmetic has loaded.
 */

import { rowPositions } from "../rows/rowPositions";
import type { TableVirtualization } from "./virtualTableModel";

/**
 * Point each windowed entry at its row's index in the page, so ARIA and
 * focus address the dataset rather than the unpinned scroll list.
 *
 * @public
 */
export function withSourceIndices<TRow>(
  virtualization: TableVirtualization<TRow>,
  sourceRows: readonly TRow[],
  rowKey: (row: TRow) => string
): TableVirtualization<TRow> {
  const positions = rowPositions(sourceRows, rowKey);
  return {
    ...virtualization,
    rows: virtualization.rows.map((entry) => ({
      ...entry,
      sourceIndex: positions.find(entry.key) ?? entry.index,
    })),
  };
}
