/**
 * What the `views` feature publishes to the shell, and what a host's custom
 * layout receives. The keys live here so the shell reads them without
 * importing the feature.
 */
import type {
  KeyedVirtualization,
  RowCallback,
  TableLabels,
} from "@adapttable/core";
import {
  type FeatureStateKey,
  featureStateKey,
  type ViewsContribution,
  type ViewsFeatureState,
} from "@adapttable/core/binding";
import type { VNodeChild } from "vue";

/** What a `views` table publishes for the shell. */
export interface VueViewsModel extends ViewsFeatureState {
  /** The modes, the mode and the active row, for the runtime view. */
  readonly contribution: ViewsContribution;
  /** Draws the host mode in place of the body; absent for `table` and `cards`. */
  readonly body: (() => VNodeChild) | undefined;
}

/** Feature-state key for the `views` feature's model. */
export function viewsModelKey(): FeatureStateKey<VueViewsModel> {
  return featureStateKey("vue-views-model");
}

/** What a window over a keyed list reads. */
export interface KeyedWindowInput {
  readonly keys: () => readonly string[];
  readonly estimateSize: () => number;
  readonly overscan: () => number | undefined;
  /** Scroll inside a box rather than the page. */
  readonly elementMode: () => boolean;
  readonly scrollElement: () => HTMLElement | null;
  /** Where the list starts in the page, for a page-scrolled list. */
  readonly scrollMargin: () => number;
  readonly active: () => boolean;
  /** Called once when the window reaches the last entry. */
  readonly onEndReached?: () => void;
  /**
   * How many items the list holds, when a key stands for several of them: a
   * line of rows. The end of the list is then counted in items, so a page
   * that only fills the last line still arms the next load.
   */
  readonly itemCount?: () => number;
  /** The last item under the key at an index, when `itemCount` is given. */
  readonly lastItemOf?: (index: number) => number;
}

/** A window over a keyed list, and a scroll that brings an entry into it. */
export interface KeyedWindowModel extends KeyedVirtualization {
  readonly scrollToIndex: (index: number) => void;
}

/**
 * Builds a window over a keyed list. `virtualize()` publishes it, so a table
 * without that feature never loads the virtualizer.
 */
export type KeyedWindowFactory = (input: KeyedWindowInput) => {
  readonly value: KeyedWindowModel;
};

/** Feature-state key for the keyed window `virtualize()` offers. */
export function keyedWindowKey(): FeatureStateKey<KeyedWindowFactory> {
  return featureStateKey("vue-keyed-window");
}

/**
 * Attributes to bind on the element that holds a custom layout's items.
 *
 * @public
 */
export interface CustomLayoutContainerProps {
  /** Measures the layout; bind it, or items-per-line cannot be read. */
  readonly ref: (element: unknown) => void;
  readonly role: "list";
  readonly "aria-label": string;
  readonly "data-adapttable-part": "view-items";
}

/**
 * Attributes to bind on one item of a custom layout.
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
  readonly onKeydown: (event: KeyboardEvent) => void;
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
  /** Bind on each line's element: measures its height, marks its index. */
  readonly lineProps: (line: { readonly index: number }) => {
    readonly ref: (element: unknown) => void;
    readonly "data-index": number;
    readonly "data-adapttable-part": "view-line";
  };
  /** Bring an item into the window. */
  readonly scrollToIndex: (index: number) => void;
}

/**
 * Everything a host layout draws from: the rows after search, filters, sort
 * and paging, the attributes that make items keyboard- and
 * screen-reader-ready, selection and the active row, the loading and empty
 * states, the table's strings, and a column's cell exactly as the table
 * renders it.
 *
 * @public
 */
export interface CustomLayoutView<TRow> {
  /** The rows to draw: after search, filters, sort and paging. */
  readonly rows: readonly TRow[];
  readonly rowId: RowCallback<[row: TRow], string>;
  readonly containerProps: CustomLayoutContainerProps;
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
  /** The column's cell content for `row`, exactly as the table renders it. */
  readonly cell: RowCallback<[row: TRow, key: string], VNodeChild>;
  /** The window, when the table composes `virtualize()`; else `undefined`. */
  readonly virtual: CustomLayoutVirtual<TRow> | undefined;
}

/**
 * How a host mode draws its layout: a render function. A host with a scoped
 * slot wraps it in one.
 *
 * @public
 */
export type CustomLayoutRender<TRow> = RowCallback<
  [view: CustomLayoutView<TRow>],
  VNodeChild
>;
