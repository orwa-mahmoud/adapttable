/**
 * What every framework's custom view layout shares: the view a host draws
 * from, and how the drawn items are measured for the keyboard.
 */
import type { RowCallback } from "../contracts/rowCallback";
import { measureItemsPerLine } from "../focus/itemNavigation";
import { itemsPerLineByWidth } from "../focus/itemsPerLine";
import type { TableLabels } from "../types";

/**
 * Everything a host layout draws from, whichever framework draws it: the rows
 * after search, filters, sort and paging, the props that make items keyboard-
 * and screen-reader-ready, selection and the active row, the loading and empty
 * states, and the table's strings. A binding adds its own cells and window.
 *
 * @typeParam TRow - The row type.
 * @typeParam TContainer - The props of the element that holds the items.
 * @typeParam TItem - The props of one item.
 *
 * @public
 */
export interface CoreCustomLayoutView<TRow, TContainer, TItem> {
  /** The rows to draw: after search, filters, sort and paging. */
  readonly rows: readonly TRow[];
  readonly rowId: RowCallback<[row: TRow], string>;
  /** What goes on the element that holds the items. */
  readonly containerProps: TContainer;
  /** What goes on one item. */
  readonly itemProps: RowCallback<[row: TRow, index: number], TItem>;
  /** Present only when the table composes selection. */
  readonly selection:
    | {
        readonly isSelected: RowCallback<[row: TRow], boolean>;
        readonly toggle: RowCallback<[row: TRow], void>;
      }
    | undefined;
  readonly activeRowId: string | undefined;
  readonly setActiveRow: (id: string | undefined) => void;
  /** The first page is still loading. */
  readonly loading: boolean;
  /** Nothing is loading and there are no rows. */
  readonly empty: boolean;
  /** The rows are empty because search or filters hid them. */
  readonly noResults: boolean;
  readonly clearSearchAndFilters: () => void;
  readonly labels: Required<TableLabels>;
  /** Whether the viewport is a phone's, before the `cards` mode applies. */
  readonly phone: boolean;
}

/**
 * What one item of a custom layout carries in every framework. A binding adds
 * its roving focus and its own event types.
 *
 * @public
 */
export interface CoreCustomLayoutItemProps {
  readonly role: "listitem";
  readonly "data-adapttable-part": "view-item";
  readonly "data-adapttable-item-index": number;
  /** `"true"` on the active row's item. */
  readonly "aria-current": "true" | undefined;
  /** Present on a selected row's item, when selection is composed. */
  readonly "data-selected": "" | undefined;
  readonly onFocus: () => void;
}

/**
 * One line of a windowed custom layout.
 *
 * @public
 */
export interface CustomLayoutLine<TRow> {
  /** Stable: the first row's id on the line. */
  readonly key: string;
  /** The line's index. */
  readonly index: number;
  /** The line's items with their absolute indexes; the last may be short. */
  readonly items: readonly { readonly row: TRow; readonly index: number }[];
}

/**
 * The window of a custom layout drawn line by line, whichever framework draws
 * it. A binding adds what goes on a line's element.
 *
 * @public
 */
export interface CoreCustomLayoutVirtual<TRow> {
  /** The lines in the window, overscan included, in order. */
  readonly lines: readonly CustomLayoutLine<TRow>[];
  /** Empty space to draw before the first line, in px. */
  readonly before: number;
  /** Empty space to draw after the last line, in px. */
  readonly after: number;
  /** Items on one line. */
  readonly perLine: number;
  /** Bring an item into the window. */
  readonly scrollToIndex: (index: number) => void;
}

/** Finds the items of a custom layout. @public */
export const VIEW_ITEM_SELECTOR = '[data-adapttable-part="view-item"]';
const LINE = '[data-adapttable-part="view-line"]';
/** Enough leading items to read the first line of any realistic grid. */
const MEASURED_ITEMS = 64;

/**
 * Items on one line, read from the drawn layout.
 *
 * @param container - The element that holds the items.
 * @param windowed - Whether the layout is drawn line by line.
 * @returns The count, or `undefined` while nothing is drawn to measure.
 *
 * @public
 */
export function measuredItemsPerLine(
  container: Element | null,
  windowed: boolean
): number | undefined {
  if (container === null) return undefined;
  if (windowed) {
    // A layout drawn line by line puts the guessed number of items on each
    // line, so the tops repeat the guess; the line's width against an item's
    // tells.
    const line = container.querySelector(LINE);
    const item = line?.querySelector(VIEW_ITEM_SELECTOR);
    if (!line || !item) return undefined;
    const gap = Number.parseFloat(getComputedStyle(line).columnGap) || 0;
    return itemsPerLineByWidth(
      line.getBoundingClientRect().width,
      item.getBoundingClientRect().width,
      gap
    );
  }
  const items = [...container.querySelectorAll(VIEW_ITEM_SELECTOR)]
    .slice(0, MEASURED_ITEMS)
    .map((item) => ({ top: item.getBoundingClientRect().top }));
  return items.length > 0 ? measureItemsPerLine(items) : undefined;
}

/**
 * Items Page Up and Page Down move by: the lines a viewport shows.
 *
 * @param container - The element that holds the items.
 * @param box - The box the layout scrolls in, or `null` for the page.
 * @param perLine - Items on one line.
 * @returns The number of items, at least one line's.
 *
 * @public
 */
export function pageItemsOf(
  container: Element | null,
  box: Element | null,
  perLine: number
): number {
  const item = container?.querySelector(VIEW_ITEM_SELECTOR);
  const lineHeight = item?.getBoundingClientRect().height ?? 0;
  // A box that has not laid out yet reads 0; the page's height stands in.
  const boxHeight = box?.clientHeight ?? 0;
  const viewport = boxHeight > 0 ? boxHeight : globalThis.innerHeight;
  const lines =
    lineHeight > 0 ? Math.max(Math.floor(viewport / lineHeight), 1) : 1;
  return lines * perLine;
}
