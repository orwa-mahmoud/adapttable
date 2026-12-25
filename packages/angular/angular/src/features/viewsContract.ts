/**
 * What a host's custom layout receives from a `views` table.
 */
import type { ColumnDef } from "@adapttable/angular";
import type { RowCallback } from "@adapttable/core";
import type {
  CoreCustomLayoutItemProps,
  CoreCustomLayoutView,
  CoreCustomLayoutVirtual,
} from "@adapttable/core/binding";
import type { TemplateRef } from "@angular/core";

/**
 * What the `adaptViewItems` directive applies to the element that holds a
 * custom layout's items.
 *
 * @public
 */
export interface CustomLayoutContainerProps {
  /** Measures the layout. */
  readonly ref: (element: Element | null) => void;
  readonly role: "list";
  readonly "aria-label": string;
  readonly "data-adapttable-part": "view-items";
}

/**
 * Attributes and listeners one item of a custom layout carries, applied by
 * the `adaptViewItem` directive.
 *
 * @public
 */
export interface CustomLayoutItemProps extends CoreCustomLayoutItemProps {
  /** Roving focus: 0 on the item the keyboard lands on, -1 elsewhere. */
  readonly tabindex: 0 | -1;
  readonly onKeyDown: (event: KeyboardEvent) => void;
  readonly onClick: (event: MouseEvent) => void;
}

/**
 * The window of a custom layout drawn line by line, when the table composes
 * `virtualize()` and is not paged. Each line's element carries the
 * `adaptViewLine` directive, which measures it.
 *
 * @public
 */
export interface CustomLayoutVirtual<
  TRow,
> extends CoreCustomLayoutVirtual<TRow> {
  /** What the `adaptViewLine` directive applies to a line's element. */
  readonly lineProps: (line: { readonly index: number }) => {
    readonly ref: (element: Element | null) => void;
    readonly "data-index": number;
    readonly "data-adapttable-part": "view-line";
  };
}

/**
 * A column's cell for one row, as the `adapt-view-cell` component draws it.
 *
 * @public
 */
export interface CustomLayoutCell<TRow> {
  readonly column: ColumnDef<TRow>;
  readonly row: TRow;
  readonly index: number;
}

/**
 * Everything a host layout draws from: the rows after search, filters, sort
 * and paging, the item attributes that make the keyboard and screen readers
 * work, selection and the active row, the loading and empty states, the
 * table's strings, and each column's cell as the table renders it. A plain
 * value inside the template context, refreshed on change.
 *
 * @public
 */
export interface CustomLayoutView<TRow> extends CoreCustomLayoutView<
  TRow,
  CustomLayoutContainerProps,
  CustomLayoutItemProps
> {
  /** The column's cell for `row`, for `adapt-view-cell`; undefined names no column. */
  readonly cell: RowCallback<
    [row: TRow, key: string],
    CustomLayoutCell<TRow> | undefined
  >;
  /** The window, when the table composes `virtualize()`; else `undefined`. */
  readonly virtual: CustomLayoutVirtual<TRow> | undefined;
}

/**
 * How a host mode draws its layout: a template whose implicit context is the
 * {@link CustomLayoutView}.
 *
 * @public
 */
export type CustomLayoutRender<TRow> = TemplateRef<{
  $implicit: CustomLayoutView<TRow>;
}>;
