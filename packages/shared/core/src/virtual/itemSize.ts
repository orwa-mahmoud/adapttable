/**
 * The estimated size of a windowed row or card.
 *
 * A module of its own: a table reads it for its first screenful, before the
 * rest of the window arithmetic is loaded.
 */

import { DEFAULT_CARD_SIZE_PX, DEFAULT_ROW_SIZE_PX } from "../constants";
import type { RowHeight } from "../rows/rowStyle";
import type { BodyChrome } from "./viewportState";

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

/**
 * A card's height on a phone, a row's on a desktop — or the host's
 * `rowHeight` — for the item at a window index.
 *
 * @public
 */
export function estimateBodyItemSize<TRow>(
  chrome: Pick<BodyChrome<TRow>, "isMobile" | "grouping" | "tree">,
  options: {
    readonly estimateCardSize?: number;
    readonly estimateRowSize?: number;
    readonly rowHeight?: RowHeight<TRow>;
  },
  scrollRows: readonly TRow[]
): (index: number) => number {
  const fallback = chrome.isMobile
    ? (options.estimateCardSize ?? DEFAULT_CARD_SIZE_PX)
    : (options.estimateRowSize ?? DEFAULT_ROW_SIZE_PX);
  return estimateFromRowHeight(options.rowHeight, fallback, (index) => {
    if (chrome.grouping) {
      const entry = chrome.grouping.entries[index];
      if (entry?.kind === "row") return { row: entry.row, index: entry.index };
      return undefined;
    }
    if (chrome.tree) {
      const entry = chrome.tree.entries[index];
      return entry ? { row: entry.row, index } : undefined;
    }
    const row = scrollRows[index];
    return row === undefined ? undefined : { row, index };
  });
}
