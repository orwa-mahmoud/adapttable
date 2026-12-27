/**
 * How many items a line of a given width holds. A module of its own: the row
 * window counts a card list's lines with it, and a custom layout its items.
 */

/**
 * How many items fit on one line, from the line's width, one item's width and
 * the gap between items, in pixels. For a layout drawn line by line, where
 * the items' tops cannot show it. At least 1.
 *
 * @public
 */
export function itemsPerLineByWidth(
  lineWidth: number,
  itemWidth: number,
  gap: number
): number {
  if (itemWidth <= 0) return 1;
  const fits = Math.floor((lineWidth + gap + 0.5) / (itemWidth + gap));
  return Math.max(fits, 1);
}
