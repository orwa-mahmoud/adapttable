/**
 * The card list's layout: as many equal cards on a line as the list's own
 * width allows.
 *
 * The browser places the cards from the track rule below, so a list that is
 * not windowed needs no measurement and is right in server HTML and on first
 * paint. The row window reads the number from the browser, in
 * `virtual/cardGridReader.ts`.
 */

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
 * The attribute a line's first card carries: the line's place in the window.
 * `data-index` stays the row's own index.
 *
 * @public
 */
export const CARD_LINE_ATTRIBUTE = "data-card-line";
