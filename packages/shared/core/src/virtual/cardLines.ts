/**
 * A card list windowed by the lines it draws.
 *
 * A grid of cards scrolls a line at a time, so the window counts lines and
 * each binding turns its slice back into the cards on them. Everything outside
 * the virtualizer keeps speaking in items: the drawn rows, the end of the
 * list, the row to scroll to. Only the window code imports this module.
 */

import type {
  KeyedVirtualization,
  TableVirtualization,
  VirtualTableRow,
} from "./virtualTableModel";

/**
 * One entry of a card list, as the line planner reads it.
 *
 * @public
 */
export interface CardLineItem {
  /** The entry's stable key. */
  readonly key: string;
  /** Takes a whole line: a group heading, a group footer, "show more", an open card. */
  readonly full?: boolean;
  /** Begins a line: the card after a separator or a full-width row. */
  readonly startsLine?: boolean;
}

/**
 * One drawn line: the items from `start` up to, not including, `end`.
 *
 * @public
 */
export interface CardLine {
  /** Stable while the line holds the same first item at the same width. */
  readonly key: string;
  /** The line's first item. */
  readonly start: number;
  /** One past the line's last item. */
  readonly end: number;
}

/**
 * Split a card list into the lines the grid draws.
 *
 * A line's key carries how many cards a line holds: the window keeps measured
 * heights by key, and a line of three is not as tall as the same first card
 * alone. With one card on a line the key is the card's own, so that list
 * windows exactly as a list of cards.
 *
 * @param items - The list's entries, in reading order.
 * @param perLine - Cards on one line.
 *
 * @public
 */
export function planCardLines(
  items: readonly CardLineItem[],
  perLine: number
): readonly CardLine[] {
  const size = Math.max(Math.floor(perLine), 1);
  const lines: CardLine[] = [];
  let start = 0;
  const close = (end: number): void => {
    const first = items[start];
    if (end > start && first !== undefined) {
      lines.push({
        key: size === 1 ? first.key : `${String(size)}:${first.key}`,
        start,
        end,
      });
    }
    start = end;
  };
  for (const [index, item] of items.entries()) {
    if (item.full === true || item.startsLine === true || index - start >= size)
      close(index);
    if (item.full === true) close(index + 1);
  }
  close(items.length);
  return lines;
}

/**
 * The line an item is on, or `-1` when no line holds it.
 *
 * @param lines - The planned lines.
 * @param index - The item.
 *
 * @public
 */
export function cardLineOf(lines: readonly CardLine[], index: number): number {
  let low = 0;
  let high = lines.length - 1;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const line = lines[middle];
    if (line === undefined) return -1;
    if (index < line.start) high = middle - 1;
    else if (index >= line.end) low = middle + 1;
    else return middle;
  }
  return -1;
}

/**
 * The items of the lines in view, in reading order.
 *
 * @param lines - The planned lines.
 * @param indices - The lines to draw.
 *
 * @public
 */
export function cardLineItems(
  lines: readonly CardLine[],
  indices: readonly number[]
): readonly number[] {
  const items: number[] = [];
  for (const index of indices) {
    const line = lines[index];
    if (line === undefined) continue;
    for (let item = line.start; item < line.end; item++) items.push(item);
  }
  return items;
}

/**
 * A line's estimate: its tallest card, because the cards of a line stretch to
 * the same height.
 *
 * @param lines - The planned lines.
 * @param estimate - One item's estimate.
 *
 * @public
 */
export function cardLineEstimate(
  lines: readonly CardLine[],
  estimate: (index: number) => number
): (line: number) => number {
  return (index) => {
    const line = lines[index];
    if (line === undefined) return estimate(index);
    let tallest = 0;
    for (let item = line.start; item < line.end; item++)
      tallest = Math.max(tallest, estimate(item));
    return tallest;
  };
}

/**
 * How many lines to draw beyond the viewport for an overscan given in cards.
 *
 * @param overscan - Extra cards either side.
 * @param perLine - Cards on one line.
 *
 * @public
 */
export function cardLineOverscan(overscan: number, perLine: number): number {
  return Math.ceil(overscan / Math.max(perLine, 1));
}

/**
 * The last item of a line, or `undefined` for no line: what the end-of-list
 * check reads. It counts items, so a page that only fills the last short line
 * still arms the next load.
 *
 * @param lines - The planned lines.
 * @param line - The last line in view.
 *
 * @public
 */
export function lastCardLineItem(
  lines: readonly CardLine[],
  line: number | undefined
): number | undefined {
  if (line === undefined) return undefined;
  const found = lines[line];
  return found === undefined ? undefined : found.end - 1;
}

/**
 * A window over lines as a window over the items on them: the same spacers,
 * every item of every line in view.
 *
 * @param lines - The planned lines.
 * @param window - The window the virtualizer gave for the lines.
 * @param measureElement - The callback the items measure with; see
 *   {@link cardLineMeasure}.
 *
 * @public
 */
export function cardLineWindow(
  lines: readonly CardLine[],
  window: KeyedVirtualization,
  measureElement: KeyedVirtualization["measureElement"] = window.measureElement
): KeyedVirtualization {
  return {
    enabled: window.enabled,
    indices: cardLineItems(lines, window.indices),
    paddingTop: window.paddingTop,
    paddingBottom: window.paddingBottom,
    measureElement,
  };
}

/**
 * A flat card list's window: the rows under a window over items, as the row
 * window hands them to a table.
 *
 * @param rows - The rows the items stand for, in the same order.
 * @param rowKey - The host's row identity.
 * @param window - The window over those items; see {@link cardLineWindow}.
 *
 * @public
 */
export function cardRowWindow<TRow>(
  rows: readonly TRow[],
  rowKey: (row: TRow) => string,
  window: KeyedVirtualization
): TableVirtualization<TRow> {
  const entries: VirtualTableRow<TRow>[] = [];
  for (const index of window.indices) {
    const row = rows[index];
    if (row !== undefined) entries.push({ row, index, key: rowKey(row) });
  }
  return {
    enabled: window.enabled,
    rows: entries,
    paddingTop: window.paddingTop,
    paddingBottom: window.paddingBottom,
    measureElement: window.measureElement,
  };
}

/**
 * The attribute a line's first card carries: the line's place in the window.
 * `data-index` stays the row's own index.
 *
 * @public
 */
export const CARD_LINE_ATTRIBUTE = "data-card-line";

type Measure = (node: Element | null) => void;

/** Which line each first item begins, by the callback that measures them. */
const LINE_STARTS = new WeakMap<Measure, ReadonlyMap<string, number>>();

/** The elements whose line this module wrote, to write it again when it moves. */
const STAMPED = new WeakSet<Element>();

/**
 * The measure callback of a list windowed by lines.
 *
 * The cards of a line are equally tall, so only a line's first card is
 * measured, and it says which line it is in {@link CARD_LINE_ATTRIBUTE}. The
 * callback knows which key begins which line; {@link cardLineMark} reads that
 * for a card. A card drawn without the attribute is read by its `data-index`,
 * its place among `items`.
 *
 * @param measure - The virtualizer's own callback, which reads
 *   {@link CARD_LINE_ATTRIBUTE}.
 * @param lines - The planned lines.
 * @param items - The entries the lines were planned from.
 * @returns A callback to use for this plan. Make a new one when the plan
 *   changes, so every card is asked again.
 *
 * @public
 */
export function cardLineMeasure(
  measure: Measure,
  lines: readonly CardLine[],
  items: readonly CardLineItem[]
): Measure {
  const starts = new Map<string, number>();
  for (const [index, line] of lines.entries()) {
    const first = items[line.start];
    if (first !== undefined) starts.set(first.key, index);
  }
  const lineMeasure: Measure = (node) => {
    if (
      node !== null &&
      (STAMPED.has(node) || !node.hasAttribute(CARD_LINE_ATTRIBUTE))
    ) {
      const item = Number.parseInt(node.getAttribute("data-index") ?? "", 10);
      const line = Number.isNaN(item) ? -1 : cardLineOf(lines, item);
      if (lines[line]?.start !== item) {
        node.removeAttribute(CARD_LINE_ATTRIBUTE);
        return;
      }
      node.setAttribute(CARD_LINE_ATTRIBUTE, String(line));
      STAMPED.add(node);
    }
    measure(node);
  };
  LINE_STARTS.set(lineMeasure, starts);
  return lineMeasure;
}

/**
 * What one card's element carries for the window.
 *
 * @public
 */
export interface CardLineMark {
  /** The measure callback, for the one card of its line that is measured. */
  readonly measure: Measure | undefined;
  /** The line this card begins, for {@link CARD_LINE_ATTRIBUTE}. */
  readonly line: number | undefined;
}

/**
 * What a card's element carries for the window: the callback and the line
 * when it begins one, neither when it does not. A callback that was not made
 * by {@link cardLineMeasure} measures every card, as a list of cards does.
 *
 * @param measure - The list's measure callback, if it is windowed.
 * @param key - The card's key among the list's entries.
 *
 * @public
 */
export function cardLineMark(
  measure: Measure | undefined,
  key: string
): CardLineMark {
  const starts = measure && LINE_STARTS.get(measure);
  if (!starts) return { measure, line: undefined };
  const line = starts.get(key);
  return { measure: line === undefined ? undefined : measure, line };
}
