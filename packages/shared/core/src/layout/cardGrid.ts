/**
 * The card list's layout: as many equal cards on a line as the list's own
 * width allows.
 *
 * The browser places the cards from the track rule below, so a list that is
 * not windowed needs no measurement and is right in server HTML and on first
 * paint. {@link readCardGrid} gives the number to the two readers that need
 * it: the row window, and nothing else in a table that never windows.
 */

import { itemsPerLineByWidth } from "../focus/itemNavigation";

/**
 * The narrowest a card gets before the list drops one card per line, in rem.
 *
 * @public
 */
export const CARD_MIN_WIDTH_REM = 18;

/**
 * As many equal card columns as the list's own width allows, and at least
 * one. `auto-fill` keeps its empty tracks, so two cards in a wide list stay
 * card-sized.
 *
 * @public
 */
export const CARD_GRID_COLUMNS = `repeat(auto-fill, minmax(min(100%, ${String(CARD_MIN_WIDTH_REM)}rem), 1fr))`;

/**
 * The card list's layout. The kit adds its own gap and padding.
 *
 * @public
 */
export const CARD_GRID_STYLE = {
  display: "grid",
  gridTemplateColumns: CARD_GRID_COLUMNS,
  alignItems: "stretch",
} as const;

/**
 * The card list of a tree: one card on a line, because the indent is what
 * shows the hierarchy.
 *
 * @public
 */
export const CARD_COLUMN_STYLE = {
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  alignItems: "stretch",
} as const;

/**
 * For every card: it never widens its column. Long content wraps or scrolls
 * inside the card, as it does in a list of one card to a line.
 *
 * @public
 */
export const CARD_CELL_STYLE = { minWidth: "0" } as const;

/**
 * For what is not a card: a group heading, a spacer, a separator, an open
 * card, the summary. It spans the list and never widens it.
 *
 * @public
 */
export const FULL_LINE_STYLE = { gridColumn: "1 / -1", minWidth: "0" } as const;

/**
 * For a card that must begin a line: the first one after the pinned cards.
 *
 * @public
 */
export const LINE_START_STYLE = { gridColumnStart: "1" } as const;

/**
 * The card list's layout for a table: several cards on a line, or one for a
 * tree.
 *
 * @param tree - Whether the rows are a tree.
 *
 * @public
 */
export function cardListStyle(
  tree: boolean
): typeof CARD_GRID_STYLE | typeof CARD_COLUMN_STYLE {
  return tree ? CARD_COLUMN_STYLE : CARD_GRID_STYLE;
}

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
  const tracks = columns.match(/[\d.]+px/g);
  if (tracks && !columns.includes("(")) return { perLine: tracks.length, gap };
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
