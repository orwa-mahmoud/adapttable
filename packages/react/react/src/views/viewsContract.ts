/**
 * What a host's custom layout receives from a `views` table.
 */

import type { RowCallback } from "@adapttable/core";
import type {
  CoreCustomLayoutItemProps,
  CoreCustomLayoutView,
  CoreCustomLayoutVirtual,
} from "@adapttable/core/binding";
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
export interface CustomLayoutItemProps extends CoreCustomLayoutItemProps {
  /** Roving focus: 0 on the item the keyboard lands on, -1 elsewhere. */
  readonly tabIndex: 0 | -1;
  readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  readonly onClick: (event: MouseEvent<HTMLElement>) => void;
}

/**
 * The window of a custom layout drawn line by line, when the table composes
 * `virtualize()` and is not paged.
 *
 * @public
 */
export interface CustomLayoutVirtual<
  TRow,
> extends CoreCustomLayoutVirtual<TRow> {
  /** Spread on each line's element: measures its height, marks its index. */
  readonly lineProps: (line: { readonly index: number }) => {
    readonly ref: ((node: Element | null) => void) | undefined;
    readonly "data-index": number;
    readonly "data-adapttable-part": "view-line";
  };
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
