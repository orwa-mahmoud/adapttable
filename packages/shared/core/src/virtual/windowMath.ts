/**
 * Window arithmetic the plain body does not run.
 *
 * A table that never windows does not import this module. Sentinels and the
 * default row-count decision stay in `viewportState.ts` and `windowDefault.ts`.
 * Whether a body is eligible to window lives here, because the plain body
 * does not ask it.
 */

import { DEFAULT_CARD_SIZE_PX, DEFAULT_ROW_SIZE_PX } from "../constants";
import type { CoreFeature, VirtualizeInput } from "../features/coreFeatures";
import { VIRTUALIZE_LABELS } from "../labelGroups/virtualizeLabels";
import type { RowHeight } from "../rows/rowStyle";
import type { RowPairMeasurer } from "./rowPairModel";
import type { BodyChrome } from "./viewportState";
import type {
  KeyedVirtualization,
  TableVirtualization,
  VirtualItemMeta,
  VirtualTableRow,
} from "./virtualTableModel";

/**
 * The row window a table renders when a keyed (grouped or tree) window is
 * armed: that window's spacers stand in for the flat one.
 *
 * @public
 */
export function resolveBodyVirtualization<TRow>(
  keyed: KeyedVirtualization,
  flat: TableVirtualization<TRow>
): TableVirtualization<TRow> {
  if (!keyed.enabled) return flat;
  return {
    enabled: true,
    rows: [],
    paddingTop: keyed.paddingTop,
    paddingBottom: keyed.paddingBottom,
    measureElement: keyed.measureElement,
  };
}

/** Each source array's row positions by key, for the key function read with. */
const sourceIndexes = /* @__PURE__ */ new WeakMap<
  readonly unknown[],
  {
    readonly rowKey: (row: never) => string;
    readonly byId: ReadonlyMap<string, number>;
  }
>();

/**
 * Where each row sits in `sourceRows`, by key. Built once per array and key
 * function, so every window update over the same rows reuses it.
 */
function sourceIndexOf<TRow>(
  sourceRows: readonly TRow[],
  rowKey: (row: TRow) => string
): ReadonlyMap<string, number> {
  const cached = sourceIndexes.get(sourceRows);
  if (cached?.rowKey === rowKey) return cached.byId;
  const byId = new Map<string, number>();
  sourceRows.forEach((row, index) => byId.set(rowKey(row), index));
  sourceIndexes.set(sourceRows, { rowKey, byId });
  return byId;
}

/**
 * Point each windowed entry at its row's index in the page, so ARIA and
 * focus address the dataset rather than the unpinned scroll list.
 *
 * @public
 */
export function withSourceIndices<TRow>(
  virtualization: TableVirtualization<TRow>,
  sourceRows: readonly TRow[],
  rowKey: (row: TRow) => string
): TableVirtualization<TRow> {
  const byId = sourceIndexOf(sourceRows, rowKey);
  return {
    ...virtualization,
    rows: virtualization.rows.map((entry) => ({
      ...entry,
      sourceIndex: byId.get(entry.key) ?? entry.index,
    })),
  };
}

/**
 * Where to scroll to bring one row into the window, or `undefined` when it
 * is already rendered (a call never fights the reader) or not windowed.
 *
 * @public
 */
export function rowScrollTarget<TRow>(
  row: TRow,
  rowKey: (row: TRow) => string,
  flat: {
    readonly virtualization: Pick<
      TableVirtualization<TRow>,
      "enabled" | "rows"
    >;
    readonly rows: readonly TRow[];
  },
  keyed: {
    readonly virtualization: Pick<KeyedVirtualization, "enabled" | "indices">;
    readonly keys: readonly string[];
  }
): { readonly window: "flat" | "keyed"; readonly index: number } | undefined {
  const id = rowKey(row);
  if (flat.virtualization.enabled) {
    if (flat.virtualization.rows.some((entry) => entry.key === id))
      return undefined;
    const index = flat.rows.findIndex((candidate) => rowKey(candidate) === id);
    return index >= 0 ? { window: "flat", index } : undefined;
  }
  if (!keyed.virtualization.enabled) return undefined;
  const index = keyed.keys.indexOf(id);
  if (index >= 0 && !keyed.virtualization.indices.includes(index)) {
    return { window: "keyed", index };
  }
  return undefined;
}

/* ── Window arithmetic ─────────────────────────────────────────────── */

/**
 * A virtualizer as the window arithmetic reads it — TanStack's, in either
 * framework package, has all of these.
 *
 * @public
 */
export interface WindowVirtualizer {
  /** Total list size, estimated where unmeasured. */
  getTotalSize(): number;
  /** Options; only the scroll margin is read. */
  readonly options: { readonly scrollMargin?: number };
  /** Measure one rendered item. */
  readonly measureElement: (node: Element | null) => void;
}

/**
 * A per-index size reader from a constant or a function.
 *
 * @public
 */
export function asSizeEstimator(
  estimateSize: number | ((index: number) => number)
): (index: number) => number {
  return typeof estimateSize === "function" ? estimateSize : () => estimateSize;
}

/**
 * Spacer height while a window is armed but has produced no slice yet.
 * Never 0 for a non-empty list: a 0-height list never intersects the
 * viewport, so the window would never appear.
 *
 * @public
 */
export function pendingListSize(
  count: number,
  measured: number,
  estimateSize: number | ((index: number) => number)
): number {
  if (measured > 0) return measured;
  if (count === 0) return 0;
  return count * asSizeEstimator(estimateSize)(0);
}

/** The spacers either side of a live slice. */
function slicePadding(
  virtualizer: WindowVirtualizer,
  items: readonly Pick<VirtualItemMeta, "start" | "end">[]
): { paddingTop: number; paddingBottom: number } {
  const first = items[0];
  const last = items.at(-1);
  if (!first || !last) return { paddingTop: 0, paddingBottom: 0 };
  const margin = virtualizer.options.scrollMargin ?? 0;
  return {
    paddingTop: Math.max(0, first.start - margin),
    paddingBottom: Math.max(
      0,
      virtualizer.getTotalSize() - (last.end - margin)
    ),
  };
}

/**
 * The rows a flat window materializes: every row when off, nothing before
 * the first slice, else the rows under the virtualizer's items.
 *
 * @public
 */
export function materializeWindowRows<TRow>(
  rows: readonly TRow[],
  rowKey: (row: TRow) => string,
  enabled: boolean,
  items: readonly VirtualItemMeta[]
): readonly VirtualTableRow<TRow>[] {
  if (!enabled) {
    return rows.map((row, index) => ({ row, index, key: rowKey(row) }));
  }
  const windowedRows: VirtualTableRow<TRow>[] = [];
  items.forEach((item) => {
    const row = rows[item.index];
    if (row !== undefined) {
      windowedRows.push({
        row,
        index: item.index,
        key: rowKey(row),
        virtualItem: item,
      });
    }
  });
  return windowedRows;
}

/**
 * The window a flat table renders from the virtualizer's current slice.
 *
 * Armed with no slice yet, it holds the list's height with a spacer rather
 * than mounting every row. A row that can expand is measured as a pair; one
 * that cannot keeps the virtualizer's cheaper element measurement.
 *
 * @public
 */
export function rowWindow<TRow>(input: {
  readonly enabled: boolean;
  readonly rows: readonly VirtualTableRow<TRow>[];
  readonly count: number;
  readonly virtualizer: WindowVirtualizer;
  readonly items: readonly VirtualItemMeta[];
  readonly estimateSize: number | ((index: number) => number);
  readonly expandable: boolean;
  readonly measureRowPair: RowPairMeasurer | undefined;
}): TableVirtualization<TRow> {
  if (!input.enabled) {
    return {
      enabled: false,
      rows: input.rows,
      paddingTop: 0,
      paddingBottom: 0,
    };
  }
  const measure = {
    measureElement: input.expandable
      ? undefined
      : input.virtualizer.measureElement,
    measureRowPair: input.expandable ? input.measureRowPair : undefined,
  };
  if (input.items.length === 0) {
    return {
      enabled: true,
      rows: input.rows,
      paddingTop: 0,
      paddingBottom: pendingListSize(
        input.count,
        input.virtualizer.getTotalSize(),
        input.estimateSize
      ),
      ...measure,
    };
  }
  return {
    enabled: true,
    rows: input.rows,
    ...slicePadding(input.virtualizer, input.items),
    ...measure,
  };
}

/**
 * The window a keyed list (grouped or tree entries) renders from the
 * virtualizer's current slice.
 *
 * @public
 */
export function keyedWindow(input: {
  readonly enabled: boolean;
  readonly count: number;
  readonly virtualizer: WindowVirtualizer;
  readonly items: readonly VirtualItemMeta[];
  readonly estimateSize: number | ((index: number) => number);
}): KeyedVirtualization {
  if (!input.enabled) {
    return {
      enabled: false,
      indices: Array.from({ length: input.count }, (_, index) => index),
      paddingTop: 0,
      paddingBottom: 0,
    };
  }
  if (input.items.length === 0) {
    return {
      enabled: true,
      indices: [],
      paddingTop: 0,
      paddingBottom: pendingListSize(
        input.count,
        input.virtualizer.getTotalSize(),
        input.estimateSize
      ),
      measureElement: input.virtualizer.measureElement,
    };
  }
  return {
    enabled: true,
    indices: input.items.map((item) => item.index),
    ...slicePadding(input.virtualizer, input.items),
    measureElement: input.virtualizer.measureElement,
  };
}

/**
 * Tells a window's owner once per row count that the last item is in view.
 *
 * The slice is a fresh array every render, so a naive check would fire on
 * every render while the last row stays in view. This re-arms only when more
 * rows load (the count grows) or the reader scrolls back off the end.
 *
 * @public
 */
export class EndReachedLatch {
  #notifiedAtCount = -1;

  /**
   * Check the current slice.
   *
   * @param active - Whether the window has a slice.
   * @param count - Items in the list.
   * @param lastIndex - The last item in the slice, if any.
   * @returns Whether to fetch more now.
   */
  check(
    active: boolean,
    count: number,
    lastIndex: number | undefined
  ): boolean {
    if (!active || count === 0) return false;
    if (lastIndex === undefined || lastIndex < count - 1) {
      this.#notifiedAtCount = -1;
      return false;
    }
    if (this.#notifiedAtCount === count) return false;
    this.#notifiedAtCount = count;
    return true;
  }
}

/* ── Column window ─────────────────────────────────────────────────── */

/** How wide a column is assumed to be when nothing has measured it. */
const DEFAULT_COLUMN_WIDTH = 160;

/**
 * The horizontal viewport: how far it has scrolled and how wide it is.
 *
 * @public
 */
export interface ColumnViewport {
  /** Distance scrolled, in either direction. */
  readonly start: number;
  /** Visible width. */
  readonly width: number;
}

/**
 * Read a scroll container's horizontal viewport. `scrollLeft` is negative
 * in RTL, so its magnitude is the distance scrolled either way.
 *
 * @public
 */
export function readColumnViewport(element: {
  readonly scrollLeft: number;
  readonly clientWidth: number;
}): ColumnViewport {
  return { start: Math.abs(element.scrollLeft), width: element.clientWidth };
}

/**
 * The side of the horizontal window a column spacer holds open.
 *
 * @public
 */
export type ColumnSpacerSide = "start" | "end";

/**
 * The windowed columns and the space the rest occupies.
 *
 * @public
 */
export interface ColumnWindowPlan<TColumn> {
  /** Whether the columns are a window rather than everything. */
  enabled: boolean;
  /** The columns to render, pinned ones first. */
  columns: readonly TColumn[];
  /** Width of the spacer before the window. */
  paddingStart: number;
  /** Width of the spacer after it. */
  paddingEnd: number;
}

/**
 * Window the columns to what is scrolled into view.
 *
 * Pinned columns are always rendered — they are on screen whatever the
 * scroll — so the window covers the scrollable columns only. The spacers
 * are logical (leading / trailing), which is what makes a wide RTL table
 * scroll correctly.
 *
 * @public
 */
export function columnWindowPlan<
  TColumn extends { readonly key: string },
>(input: {
  readonly columns: readonly TColumn[];
  readonly enabled: boolean;
  readonly viewport: ColumnViewport;
  readonly widths?: Readonly<Record<string, number>>;
  readonly pinnedKeys?: ReadonlySet<string>;
  readonly pinnedSides?: Readonly<Record<string, "start" | "end">>;
  readonly leadingWidth?: number;
  readonly trailingWidth?: number;
  readonly overscan?: number;
}): ColumnWindowPlan<TColumn> {
  const { columns, widths, pinnedKeys, overscan = 3 } = input;
  const pinnedWidth = columns.reduce(
    (total, column) =>
      total +
      (pinnedKeys?.has(column.key)
        ? (widths?.[column.key] ?? DEFAULT_COLUMN_WIDTH)
        : 0),
    0
  );
  const leading = input.leadingWidth ?? 0;
  const viewport = {
    start: Math.max(0, input.viewport.start - leading),
    width: Math.max(
      0,
      input.viewport.width -
        pinnedWidth -
        Math.max(0, leading - input.viewport.start) -
        (input.trailingWidth ?? 0)
    ),
  };
  if (!input.enabled || viewport.width === 0) {
    return { enabled: false, columns, paddingStart: 0, paddingEnd: 0 };
  }
  const widthOf = (column: TColumn | undefined) =>
    (column && widths?.[column.key]) ?? DEFAULT_COLUMN_WIDTH;
  const pinned = columns.filter((column) => pinnedKeys?.has(column.key));
  const scrollable = columns.filter((column) => !pinnedKeys?.has(column.key));

  let offset = 0;
  let first = scrollable.length;
  let last = -1;
  const offsets: number[] = [];
  for (const [index, column] of scrollable.entries()) {
    const width = widthOf(column);
    offsets.push(offset);
    const end = offset + width;
    if (end > viewport.start && offset < viewport.start + viewport.width) {
      first = Math.min(first, index);
      last = Math.max(last, index);
    }
    offset = end;
  }
  if (last === -1) {
    // Scrolled past everything (or nothing measurable yet): show the head of
    // the table rather than an empty row.
    first = 0;
    last = Math.min(scrollable.length - 1, overscan * 2);
  }
  const from = Math.max(0, first - overscan);
  const to = Math.min(scrollable.length - 1, last + overscan);
  return {
    enabled: true,
    columns: [
      ...pinned.filter((column) => input.pinnedSides?.[column.key] !== "end"),
      ...scrollable.slice(from, to + 1),
      ...pinned.filter((column) => input.pinnedSides?.[column.key] === "end"),
    ],
    paddingStart: offsets[from] ?? 0,
    paddingEnd: Math.max(
      0,
      offset - ((offsets[to] ?? 0) + widthOf(scrollable[to] ?? columns[0]))
    ),
  };
}

/** Logical scroll offset needed to reveal an unpinned column inside its unobscured viewport. @public */
export function columnScrollTarget(input: {
  readonly columns: readonly { readonly key: string }[];
  readonly columnKey: string;
  readonly viewport: ColumnViewport;
  readonly widths?: Readonly<Record<string, number>>;
  readonly pinnedKeys?: ReadonlySet<string>;
  /** Width preceding data columns, including injected selection/reorder controls. */
  readonly leadingWidth?: number;
  /** Visible reserved trailing controls outside the data viewport. */
  readonly trailingWidth?: number;
}): number | undefined {
  if (input.pinnedKeys?.has(input.columnKey)) return undefined;
  const pinnedWidth = input.columns.reduce(
    (total, column) =>
      total +
      (input.pinnedKeys?.has(column.key)
        ? (input.widths?.[column.key] ?? DEFAULT_COLUMN_WIDTH)
        : 0),
    0
  );
  const usableWidth = Math.max(
    0,
    input.viewport.width - pinnedWidth - (input.trailingWidth ?? 0)
  );
  const scrollable = input.columns.filter(
    (column) => !input.pinnedKeys?.has(column.key)
  );
  const index = scrollable.findIndex(
    (column) => column.key === input.columnKey
  );
  if (index < 0) return undefined;
  const widthOf = (column: { readonly key: string }) =>
    input.widths?.[column.key] ?? DEFAULT_COLUMN_WIDTH;
  const start =
    (input.leadingWidth ?? 0) +
    scrollable
      .slice(0, index)
      .reduce((offset, column) => offset + widthOf(column), 0);
  return columnRevealOffset(
    start,
    widthOf(scrollable[index]!),
    input.viewport.start,
    usableWidth
  );
}

function columnRevealOffset(
  start: number,
  width: number,
  viewportStart: number,
  usableWidth: number
): number | undefined {
  if (width > usableWidth) return start === viewportStart ? undefined : start;
  if (start < viewportStart) return start;
  if (start + width > viewportStart + usableWidth)
    return Math.max(0, start + width - usableWidth);
  return undefined;
}

/**
 * Whether the body is a real row or card list a window can apply to.
 *
 * A paged body normally needs none: the page size already bounds it.
 * Grouping and trees break that bound — a page of thirty rows walks out as
 * a hundred and forty entries — so an expanded page is eligible too.
 *
 * @public
 */
export function isBodyEligible<TRow>(
  chrome: Pick<
    BodyChrome<TRow>,
    "grouping" | "tree" | "isPaged" | "source" | "body"
  >
): boolean {
  const expanded = chrome.grouping !== undefined || chrome.tree !== undefined;
  return (
    (!chrome.isPaged || expanded) &&
    !chrome.source.error &&
    (chrome.body === "desktop" || chrome.body === "mobile")
  );
}

/**
 * Whether `virtualize` was asked for on a body it cannot window: a paged,
 * flat table.
 *
 * @public
 */
export function virtualizeIgnoredOnPage<TRow>(
  virtualize: boolean,
  chrome: Pick<BodyChrome<TRow>, "grouping" | "tree" | "source">
): boolean {
  const expanded = chrome.grouping !== undefined || chrome.tree !== undefined;
  return virtualize && chrome.source.paginationMode === "paged" && !expanded;
}

/**
 * Virtualizer estimate from a constant or per-row height.
 *
 * @public
 */
export function estimateFromRowHeight<TRow>(
  rowHeight: RowHeight<TRow> | undefined,
  fallback: number,
  rowAt: (index: number) => { row: TRow; index: number } | undefined
): (index: number) => number {
  if (rowHeight === undefined) return () => fallback;
  if (typeof rowHeight === "number") return () => rowHeight;
  return (index: number) => {
    const found = rowAt(index);
    if (!found) return fallback;
    return rowHeight(found.row, found.index);
  };
}

/**
 * A card's height on a phone, a row's on a desktop — or the host's
 * `rowHeight` — for the item at a window index.
 *
 * @public
 */
export function estimateBodyItemSize<TRow>(
  chrome: Pick<BodyChrome<TRow>, "isMobile" | "grouping" | "tree">,
  options: {
    readonly estimateCardSize?: number;
    readonly estimateRowSize?: number;
    readonly rowHeight?: RowHeight<TRow>;
  },
  scrollRows: readonly TRow[]
): (index: number) => number {
  const fallback = chrome.isMobile
    ? (options.estimateCardSize ?? DEFAULT_CARD_SIZE_PX)
    : (options.estimateRowSize ?? DEFAULT_ROW_SIZE_PX);
  return estimateFromRowHeight(options.rowHeight, fallback, (index) => {
    if (chrome.grouping) {
      const entry = chrome.grouping.entries[index];
      if (entry?.kind === "row") return { row: entry.row, index: entry.index };
      return undefined;
    }
    if (chrome.tree) {
      const entry = chrome.tree.entries[index];
      return entry ? { row: entry.row, index } : undefined;
    }
    const row = scrollRows[index];
    return row === undefined ? undefined : { row, index };
  });
}

/**
 * Which of the body's three windows is armed — grouped entries, tree
 * entries or flat rows, at most one — or none.
 *
 * @public
 */
export type BodyWindowKind = "grouped" | "tree" | "flat" | "none";

/**
 * Which window a body arms. Grouping outranks a tree; a flat window covers
 * everything else.
 *
 * @public
 */
export function bodyWindowKind<TRow>(
  virtualize: boolean,
  chrome: Pick<
    BodyChrome<TRow>,
    "grouping" | "tree" | "isPaged" | "source" | "body"
  >
): BodyWindowKind {
  if (!virtualize || !isBodyEligible(chrome)) return "none";
  if (chrome.grouping) return "grouped";
  if (chrome.tree) return "tree";
  return "flat";
}

/** The keys of a walked model's entries — one shape for groups and trees. */
export function entryKeys(entries?: readonly { key: string }[]): string[] {
  return entries?.map((entry) => entry.key) ?? [];
}

/**
 * Desktop detail is a sibling of the row, so the window measures the pair.
 * A mobile card nests the detail inside the card — one element, not a pair.
 *
 * @public
 */
export function measureRowDetailAsPair(
  isMobile: boolean,
  renderRowDetail: unknown
): boolean {
  return !isMobile && renderRowDetail !== undefined;
}

/**
 * Document Y of an element — what a window virtualizer wants as its scroll
 * margin, so a list that is not at y=0 does not treat the page chrome above
 * it as already-scrolled rows.
 *
 * @public
 */
export function documentOffsetTop(element: Element): number {
  return Math.max(
    0,
    Math.round(element.getBoundingClientRect().top + globalThis.scrollY)
  );
}

const LIST_SELECTOR =
  '[data-adapttable-part="tbody"], [data-adapttable-part="cards"]';

/**
 * The virtualized list node inside a table root, or the root itself.
 *
 * @public
 */
export function virtualListElement(root: Element | null): Element | null {
  if (!root) return null;
  return root.querySelector(LIST_SELECTOR) ?? root;
}

/**
 * A window virtualizer's scroll margin for a mounted table root or scroll box.
 *
 * @public
 */
export function measureWindowScrollMargin(root: Element | null): number {
  const list = virtualListElement(root);
  return list === null ? 0 : documentOffsetTop(list);
}

/**
 * Copy the fields a window virtualizer reports, dropping anything else it
 * carries.
 *
 * @public
 */
export function virtualItemMeta(item: VirtualItemMeta): VirtualItemMeta {
  return {
    index: item.index,
    start: item.start,
    end: item.end,
    size: item.size,
    key: item.key,
    lane: item.lane,
  };
}

/**
 * Slice a flat grouped model to the virtual window indices.
 *
 * @public
 */
export function windowGroupedEntries<TEntry>(
  entries: readonly TEntry[],
  indices: readonly number[]
): readonly TEntry[] {
  if (indices.length === entries.length) return entries;
  return indices.flatMap((index) => {
    const entry = entries[index];
    return entry === undefined ? [] : [entry];
  });
}

/**
 * Render only the rows in view.
 *
 * The factory and its notice string live with the window. A table that never
 * windows does not import them.
 *
 * @public
 */
export function coreVirtualize(options: VirtualizeInput = true): CoreFeature {
  const patch =
    typeof options === "boolean"
      ? { virtualize: options }
      : { virtualize: true, ...options };
  return {
    id: "virtualize",
    apply: () => patch,
    labels: VIRTUALIZE_LABELS,
  };
}
