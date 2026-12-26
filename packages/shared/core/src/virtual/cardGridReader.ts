/**
 * How many cards a line of the list holds, read from the browser.
 *
 * Only the row window counts lines of cards, so this ships with the window's
 * arithmetic and a table that never windows does not load it.
 */

import { itemsPerLineByWidth } from "../focus/itemsPerLine";
import { CARD_MIN_WIDTH_REM } from "../layout/cardGrid";

/**
 * What the card list looks like now.
 *
 * @public
 */
export interface CardGrid {
  /** Cards on one line, at least 1. */
  readonly perLine: number;
  /** The space between two lines, in pixels. */
  readonly gap: number;
}

/**
 * A list with one card on a line and no space between lines: what a list is
 * until it is read.
 *
 * @public
 */
export const ONE_CARD_PER_LINE: CardGrid = { perLine: 1, gap: 0 };

/**
 * How many cards one line of the list holds, from the list's own width.
 *
 * Reads the columns the browser resolved, so a host's own grid gives its own
 * number and a scrollbar inside the list is already counted. A list that is
 * not a grid holds one card on a line. Falls back to the width when the
 * columns are not resolved yet.
 *
 * @param list - The card list element.
 *
 * @public
 */
export function readCardGrid(list: Element | null): CardGrid {
  if (list === null) return ONE_CARD_PER_LINE;
  const style = getComputedStyle(list);
  if (!style.display.includes("grid")) return ONE_CARD_PER_LINE;
  const gap = Number.parseFloat(style.rowGap) || 0;
  const columns = style.gridTemplateColumns;
  const tracks = columns.split(" ").filter((track) => track.endsWith("px"));
  if (tracks.length > 0 && !columns.includes("("))
    return { perLine: tracks.length, gap };
  // A grid with no columns of its own draws one implicit column.
  if (columns === "none" || list.clientWidth === 0) return { perLine: 1, gap };
  const rem =
    Number.parseFloat(
      getComputedStyle(list.ownerDocument.documentElement).fontSize
    ) || 16;
  const columnGap = Number.parseFloat(style.columnGap) || 0;
  return {
    perLine: itemsPerLineByWidth(
      list.clientWidth,
      CARD_MIN_WIDTH_REM * rem,
      columnGap
    ),
    gap,
  };
}

/**
 * Keep reading a card list's grid: now, and whenever the list changes size.
 *
 * @param list - The card list element.
 * @param report - Receives each read; the same grid may be reported twice.
 * @returns Stops watching.
 *
 * @public
 */
export function observeCardGrid(
  list: Element,
  report: (grid: CardGrid) => void
): () => void {
  const read = (): void => {
    report(readCardGrid(list));
  };
  read();
  if (typeof ResizeObserver === "undefined") return () => undefined;
  const observer = new ResizeObserver(read);
  observer.observe(list);
  return () => {
    observer.disconnect();
  };
}

/**
 * Whether two reads of the card list say the same thing.
 *
 * @public
 */
export function sameCardGrid(a: CardGrid, b: CardGrid): boolean {
  return a.perLine === b.perLine && a.gap === b.gap;
}
