/**
 * Keyboard movement between the items of a custom layout: a list, or a grid
 * of cards laid out in lines. Pure — the bindings measure the layout and move
 * real focus; this decides where it goes.
 */

/** The layout an item move reads. */
export interface ItemNavigationLayout {
  /** How many items the layout holds. */
  readonly count: number;
  /** Items on one line: 1 for a list. */
  readonly perLine: number;
  /** Items Page Up and Page Down move by. */
  readonly pageItems: number;
  /** The writing direction; right-to-left swaps the arrow keys. */
  readonly dir: "ltr" | "rtl";
}

function within(target: number, count: number, from: number): number {
  return target >= 0 && target < count ? target : from;
}

function clamp(target: number, count: number): number {
  return Math.min(Math.max(target, 0), count - 1);
}

/**
 * Where focus goes from item `index` on `key`.
 *
 * Left and right step one item in reading order, so the last item of a line
 * moves to the first of the next; up and down move a whole line. A move off
 * either end stays put; Page Up and Page Down stop at the ends.
 *
 * @param index - The focused item.
 * @param key - The `KeyboardEvent.key` pressed.
 * @param layout - The layout's shape.
 * @returns The item to focus, or `undefined` for a key this does not handle.
 *
 * @public
 */
export function moveItemFocus(
  index: number,
  key: string,
  layout: ItemNavigationLayout
): number | undefined {
  const { count, perLine, pageItems, dir } = layout;
  if (count <= 0) return undefined;
  const forward = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
  const back = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
  switch (key) {
    case forward:
      return within(index + 1, count, index);
    case back:
      return within(index - 1, count, index);
    case "ArrowDown":
      return within(index + perLine, count, index);
    case "ArrowUp":
      return within(index - perLine, count, index);
    case "Home":
      return 0;
    case "End":
      return count - 1;
    case "PageDown":
      return clamp(index + pageItems, count);
    case "PageUp":
      return clamp(index - pageItems, count);
    default:
      return undefined;
  }
}

/**
 * How many leading items share the first item's line, from each item's top
 * edge in pixels (rounded to whole pixels). At least 1.
 *
 * @public
 */
export function measureItemsPerLine(
  items: readonly { readonly top: number }[]
): number {
  const first = items[0];
  if (first === undefined) return 1;
  const top = Math.round(first.top);
  let perLine = 0;
  for (const item of items) {
    if (Math.round(item.top) !== top) break;
    perLine += 1;
  }
  return Math.max(perLine, 1);
}

/**
 * How many lines `count` items fill at `perLine` a line.
 *
 * @public
 */
export function lineCount(count: number, perLine: number): number {
  return Math.ceil(count / Math.max(perLine, 1));
}

/**
 * The line item `index` sits on.
 *
 * @public
 */
export function lineOfIndex(index: number, perLine: number): number {
  return Math.floor(index / Math.max(perLine, 1));
}

/**
 * The one item Tab stops at: the last one focused, else the first item drawn
 * when a scroll has taken that one out of the window.
 *
 * @param last - The item focused last.
 * @param count - How many items the layout holds.
 * @param perLine - Items on one line.
 * @param lines - The lines a windowed layout draws; `undefined` when it draws
 *   every item.
 * @returns The item's index.
 *
 * @public
 */
export function tabStopItem(
  last: number,
  count: number,
  perLine: number,
  lines: readonly number[] | undefined
): number {
  const item = Math.min(last, Math.max(count - 1, 0));
  const first = lines?.[0];
  return first === undefined || lines?.includes(lineOfIndex(item, perLine))
    ? item
    : first * Math.max(perLine, 1);
}

/**
 * The items of one line with their absolute indexes; the last line may be
 * short.
 *
 * @public
 */
export function lineItems<TRow>(
  rows: readonly TRow[],
  line: number,
  perLine: number
): readonly { readonly row: TRow; readonly index: number }[] {
  const size = Math.max(perLine, 1);
  const start = line * size;
  return rows
    .slice(start, start + size)
    .map((row, offset) => ({ row, index: start + offset }));
}
