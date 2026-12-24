/**
 * What a host's custom layout receives from a `views` table.
 */

import type { RowCallback } from "@adapttable/core";
import type { CoreCustomLayoutView } from "@adapttable/core/binding";
import type { KeyboardEvent, MouseEvent, ReactNode } from "react";

/**
 * Props to spread on the element that holds a custom layout's items.
 *
 * @public
 */
export interface CustomLayoutContainerProps {
  /** Measures the layout; spread it, or items-per-line cannot be read. */
  readonly ref: (node: HTMLElement | null) => void;
  readonly role: "list";
  readonly "aria-label": string;
  readonly "data-adapttable-part": "view-items";
}

/**
 * Props to spread on one item of a custom layout.
 *
 * @public
 */
export interface CustomLayoutItemProps {
  /** Roving focus: 0 on the item the keyboard lands on, -1 elsewhere. */
  readonly tabIndex: 0 | -1;
  readonly role: "listitem";
  readonly "data-adapttable-part": "view-item";
  readonly "data-adapttable-item-index": number;
  /** `"true"` on the active row's item. */
  readonly "aria-current": "true" | undefined;
  /** Present on a selected row's item, when selection is composed. */
  readonly "data-selected": "" | undefined;
  readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  readonly onClick: (event: MouseEvent<HTMLElement>) => void;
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
 * The window of a custom layout drawn line by line, when the table composes
 * `virtualize()` and is not paged.
 *
 * @public
 */
export interface CustomLayoutVirtual<TRow> {
  /** The lines in the window, overscan included, in order. */
  readonly lines: readonly CustomLayoutLine<TRow>[];
  /** Empty space to draw before the first line, in px. */
  readonly before: number;
  /** Empty space to draw after the last line, in px. */
  readonly after: number;
  /** Items on one line. */
  readonly perLine: number;
  /** Spread on each line's element: measures its height, marks its index. */
  readonly lineProps: (line: { readonly index: number }) => {
    readonly ref: ((node: Element | null) => void) | undefined;
    readonly "data-index": number;
    readonly "data-adapttable-part": "view-line";
  };
  /** Bring an item into the window. */
  readonly scrollToIndex: (index: number) => void;
}

/**
 * Everything a host layout draws from: the rows after search, filters, sort
 * and paging, the props that make items keyboard- and screen-reader-ready,
 * selection and the active row, the loading and empty states, the table's
 * strings, and a column's cell exactly as the table renders it.
 *
 * @public
 */
export interface CustomLayoutView<TRow> extends CoreCustomLayoutView<
  TRow,
  CustomLayoutContainerProps,
  CustomLayoutItemProps
> {
  /** The column's cell content for `row`, exactly as the table renders it. */
  readonly cell: RowCallback<[row: TRow, key: string], ReactNode>;
  /** The window, when the table composes `virtualize()`; else `undefined`. */
  readonly virtual: CustomLayoutVirtual<TRow> | undefined;
}

/**
 * How a host mode draws its layout.
 *
 * @public
 */
export type CustomLayoutRender<TRow> = RowCallback<
  [view: CustomLayoutView<TRow>],
  ReactNode
>;
