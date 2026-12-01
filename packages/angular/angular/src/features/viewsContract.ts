/**
 * What a host's custom layout receives from a `views` table.
 */
import type { ColumnDef } from "@adapttable/angular";
import type { RowCallback, TableLabels } from "@adapttable/core";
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
export interface CustomLayoutItemProps {
  /** Roving focus: 0 on the item the keyboard lands on, -1 elsewhere. */
  readonly tabindex: 0 | -1;
  readonly role: "listitem";
  readonly "data-adapttable-part": "view-item";
  readonly "data-adapttable-item-index": number;
  /** `"true"` on the active row's item. */
  readonly "aria-current": "true" | undefined;
  /** Present on a selected row's item, when selection is composed. */
  readonly "data-selected": "" | undefined;
  readonly onKeyDown: (event: KeyboardEvent) => void;
  readonly onClick: (event: MouseEvent) => void;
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
 * `virtualize()` and is not paged. Each line's element carries the
 * `adaptViewLine` directive, which measures it.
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
  /** What the `adaptViewLine` directive applies to a line's element. */
  readonly lineProps: (line: { readonly index: number }) => {
    readonly ref: (element: Element | null) => void;
    readonly "data-index": number;
    readonly "data-adapttable-part": "view-line";
  };
  /** Bring an item into the window. */
  readonly scrollToIndex: (index: number) => void;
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
export interface CustomLayoutView<TRow> {
  /** The rows to draw: after search, filters, sort and paging. */
  readonly rows: readonly TRow[];
  readonly rowId: RowCallback<[row: TRow], string>;
  /** What the `adaptViewItems` directive applies to the items' container. */
  readonly containerProps: CustomLayoutContainerProps;
  /** What the `adaptViewItem` directive applies to one item. */
  readonly itemProps: RowCallback<
    [row: TRow, index: number],
    CustomLayoutItemProps
  >;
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
