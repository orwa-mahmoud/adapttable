/**
 * Table chrome state — the decisions a finished table makes about its own
 * frame, before any kit draws it.
 *
 * Which body region renders, why it is empty, whether a refresh is in
 * flight, whether the footer shows, how clearing filters works, when the
 * selection observer fires, whether reorder is live, the notices for features that cannot run, the filter trigger's
 * toggle and when the table scrolls back to the top. Every binding answers
 * these the same way, so the answers live here.
 */
import { REORDER_COLUMN_KEY } from "../columns/columnMenuModel";
import type { SortLevel } from "../contracts/query";
import type { TableSource } from "../source/TableSource";
import {
  collectFeatureNotices,
  type CollectFeatureNoticesInput,
  type FeatureNotice,
  type FeatureNoticeLabels,
} from "../state/featureNotices";
import { stableKey } from "../utils/stableKey";

/**
 * Which body region a table renders.
 *
 * @public
 */
export type ChromeBodyRegion = "skeleton" | "empty" | "mobile" | "desktop";

/**
 * Which body region renders: a skeleton while the first load has no rows,
 * the empty state when nothing is left to show, else the card list on a
 * phone and the table on a desktop.
 *
 * @public
 */
export function chromeBodyRegion(input: {
  readonly isLoading: boolean;
  readonly rowCount: number;
  readonly isEmpty: boolean;
  readonly isMobile: boolean;
}): ChromeBodyRegion {
  if (input.isLoading && input.rowCount === 0) return "skeleton";
  if (input.isEmpty) return "empty";
  return input.isMobile ? "mobile" : "desktop";
}

/**
 * Why the body is empty. Zero rows under an active search or filter is
 * "nothing matched" (offer a clear), not "nothing exists".
 *
 * @public
 */
export function chromeEmptyVariant(input: {
  readonly activeFilterCount: number;
  readonly extra?: Readonly<Record<string, unknown>>;
  readonly search: string;
}): "noData" | "noResults" {
  const hasSourceFilters = Object.keys(input.extra ?? {}).length > 0;
  return input.activeFilterCount > 0 || hasSourceFilters || input.search !== ""
    ? "noResults"
    : "noData";
}

/**
 * Whether an empty view stands under a header that stays, in the place of the
 * rows, instead of replacing the table: only while the columns' filters live
 * in the header and a search or filter matched nothing. The reader is typing
 * in that header, so the field, its popover and the focus have to outlive the
 * rows. A card list has no header, so a phone's empty view stands alone.
 *
 * @param input - The body region, why it is empty, and where the filters are.
 * @returns Whether to draw the table without rows above the empty view.
 *
 * @public
 */
export function chromeEmptyUnderHeader(input: {
  readonly body: ChromeBodyRegion;
  readonly emptyVariant: "noData" | "noResults";
  readonly headerFilters: boolean;
  readonly isMobile: boolean;
}): boolean {
  return (
    input.headerFilters &&
    input.body === "empty" &&
    input.emptyVariant === "noResults" &&
    !input.isMobile
  );
}

/**
 * Whether a background refresh is in flight: fetching, but neither the
 * first load nor a load-more, so the rows on screen may be stale.
 *
 * @public
 */
export function chromeIsRefreshing(
  source: Pick<
    TableSource<unknown>,
    "isFetching" | "isLoading" | "isFetchingNextPage"
  >
): boolean {
  return Boolean(
    source.isFetching && !source.isLoading && !source.isFetchingNextPage
  );
}

/**
 * Whether the paged footer renders: the table draws its own pager, it is
 * paged, there is no error, and there are rows to count, pages to reach
 * without a count, or something loading.
 *
 * @param source - The table's source.
 * @param pager - The table's `pager` option; `false` leaves the pager out.
 * @returns Whether to draw the footer pager.
 *
 * @public
 */
export function chromeShowFooter(
  source: Pick<
    TableSource<unknown>,
    | "paginationMode"
    | "error"
    | "total"
    | "pageCount"
    | "isLoading"
    | "isFetching"
  >,
  pager: boolean | undefined = true
): boolean {
  return (
    pager !== false &&
    source.paginationMode === "paged" &&
    !source.error &&
    (source.total > 0 ||
      source.pageCount !== undefined ||
      source.isLoading ||
      source.isFetching)
  );
}

/**
 * Clear every filter, then tell the host. `onClearFilters` is a
 * notification: the table always performs the clear itself.
 *
 * @public
 */
export function clearChromeFilters(
  source: Pick<TableSource<unknown>, "clearExtras" | "setFilterTree">,
  onClearFilters?: () => void
): void {
  source.clearExtras();
  source.setFilterTree?.(undefined);
  onClearFilters?.();
}

/**
 * Clear everything that narrows the rows — the search, the filter extras and
 * the filter tree — then tell the host. This is what an empty "no results"
 * view offers: a search alone can be what matched nothing.
 *
 * @param source - The source whose filters are cleared.
 * @param setSearch - The binding's search setter, so its search box follows.
 * @param onClearFilters - Host notification, called after the clear.
 *
 * @public
 */
export function clearSearchAndFilters(
  source: Pick<TableSource<unknown>, "clearExtras" | "setFilterTree">,
  setSearch: (term: string) => void,
  onClearFilters?: () => void
): void {
  setSearch("");
  clearChromeFilters(source, onClearFilters);
}

/**
 * The ids to hand an uncontrolled selection observer, or `undefined` when it
 * must stay quiet: a controlled selection already reports every change
 * synchronously, and echoing it would double-fire.
 *
 * Call it whenever the selected set's identity changes (and once on mount);
 * the set only changes identity when the selection does.
 *
 * @public
 */
export function selectionObserverIds(
  controlled: boolean,
  selectedIds: ReadonlySet<string> | undefined
): string[] | undefined {
  if (controlled || !selectedIds) return undefined;
  return [...selectedIds];
}

/**
 * Whether row reorder is composed, and the state to render when its column
 * is also visible.
 *
 * @public
 */
export function rowReorderEnablement<TState>(
  published: TState | undefined,
  isHidden: (key: string) => boolean
): {
  readonly hasRowReorder: boolean;
  readonly rowReorder: TState | undefined;
} {
  const hasRowReorder = published !== undefined;
  return {
    hasRowReorder,
    rowReorder:
      hasRowReorder && !isHidden(REORDER_COLUMN_KEY) ? published : undefined,
  };
}

/**
 * The options a table's feature notices read.
 *
 * @public
 */
export interface ChromeFeatureNoticesInput<TRow> {
  /** The table's options, as composed. */
  readonly options: Pick<
    CollectFeatureNoticesInput<TRow>,
    | "virtualize"
    | "onCellEdit"
    | "rowEditing"
    | "onRowEdit"
    | "batchEditing"
    | "onBatchEdit"
    | "exportCsv"
  > & {
    readonly pinnedRowIds?: unknown;
    readonly onPinnedRowIdsChange?: unknown;
  };
  /** The view source. */
  readonly source: Pick<
    TableSource<TRow>,
    "paginationMode" | "allFilteredRows" | "groups" | "total" | "capabilities"
  >;
  /** What the host asked to group by. */
  readonly groupByKeys: readonly string[];
  /** Whether row reorder was composed. */
  readonly rowReorderRequested: boolean;
  /** Whether grouping or a tree is armed. */
  readonly nestedArmed: boolean;
  /** Whether any declared column is editable. */
  readonly hasEditableColumn: boolean;
  /** Resolved labels. */
  readonly labels: FeatureNoticeLabels;
}

/**
 * The opted-in features that cannot run, raised by the chrome — a table
 * told to group by a key its source cannot group on has to say so even when
 * the feature that would have grouped was never imported.
 *
 * @public
 */
export function chromeFeatureNotices<TRow>(
  input: ChromeFeatureNoticesInput<TRow>
): readonly FeatureNotice[] {
  const { options, source } = input;
  return collectFeatureNotices({
    virtualize: options.virtualize,
    paginationMode: source.paginationMode,
    groupByKeys: input.groupByKeys,
    allFilteredRows: source.allFilteredRows,
    serverGroups: source.groups,
    total: source.total,
    capabilities: source.capabilities,
    rowPinningRequested:
      options.pinnedRowIds !== undefined ||
      options.onPinnedRowIdsChange !== undefined,
    rowReorderRequested: input.rowReorderRequested,
    nestedArmed: input.nestedArmed,
    hasEditableColumn: input.hasEditableColumn,
    onCellEdit: options.onCellEdit,
    rowEditing: options.rowEditing,
    onRowEdit: options.onRowEdit,
    batchEditing: options.batchEditing,
    onBatchEdit: options.onBatchEdit,
    exportCsv: options.exportCsv,
    labels: input.labels,
  });
}

/**
 * The root's `data-adapttable-notices` value, or `undefined` to remove it.
 *
 * @public
 */
export function featureNoticesAttribute(
  notices: readonly Pick<FeatureNotice, "kind">[]
): string | undefined {
  const value = notices.map((notice) => notice.kind).join(" ");
  return value === "" ? undefined : value;
}

/**
 * Write {@link featureNoticesAttribute} onto the table root.
 *
 * @public
 */
export function applyFeatureNoticesAttribute(
  root: HTMLElement | null,
  notices: readonly Pick<FeatureNotice, "kind">[]
): void {
  if (!root) return;
  const value = featureNoticesAttribute(notices);
  if (value) root.dataset.adapttableNotices = value;
  else delete root.dataset.adapttableNotices;
}

/**
 * A toggle for the Filters trigger that survives every kit's outside-close.
 *
 * Some kits close the popover on the trigger's own pointer-down; a plain
 * toggle on click then instantly reopens it, so the button could never close
 * the popover. This records whether the overlay was open at pointer-down:
 * if the kit closed it in between, the click is swallowed.
 *
 * @public
 */
export class FilterTriggerToggleState {
  #wasOpenAtPointerDown = false;

  /**
   * The press began on the trigger.
   *
   * @param open - Whether the overlay is open right now.
   */
  pointerDown(open: boolean): void {
    this.#wasOpenAtPointerDown = open;
  }

  /**
   * The trigger was clicked.
   *
   * @param open - Whether the overlay is open right now.
   * @returns Whether the click should toggle the overlay.
   */
  click(open: boolean): boolean {
    const closedByKit = this.#wasOpenAtPointerDown && !open;
    this.#wasOpenAtPointerDown = false;
    return !closedByKit;
  }
}

/**
 * The values whose change scrolls the table back below the sticky chrome:
 * search, sort, active filters, and the page — the page only when paged,
 * because an infinite list's page grows at the bottom while the reader is
 * mid-scroll. An infinite list reads as its first page, so turning page one
 * into cards (which load more instead of paging) does not scroll.
 *
 * @public
 */
export function scrollResetKeys(
  source: Pick<
    TableSource<unknown>,
    "search" | "sortLevels" | "paginationMode" | "page"
  >,
  activeFilterCount: number
): readonly (string | number)[] {
  return [
    source.search,
    stableKey(source.sortLevels),
    source.paginationMode === "paged" ? source.page : 1,
    activeFilterCount,
  ];
}

/**
 * How far to scroll the page so the table sits `gap` below the sticky
 * chrome, or `undefined` when its top is already in view.
 *
 * @param top - The table's top edge, relative to the viewport.
 * @param offset - The sticky chrome's height (`stickyTop`).
 * @param gap - The space to leave below the chrome.
 * @returns The distance to scroll by, negative to scroll up.
 *
 * @public
 */
export function tableTopScrollDelta(
  top: number,
  offset: number,
  gap: number
): number | undefined {
  return top < offset ? top - offset - gap : undefined;
}

/**
 * The rows in the whole dataset, for a card list's `aria-setsize`: a
 * windowed list states its size per item.
 *
 * @public
 */
export function cardSetSize(
  source: Pick<TableSource<unknown>, "total" | "rows">,
  windowStart: number
): number {
  return Math.max(source.total, windowStart + source.rows.length);
}

/**
 * A rendered card's position in a list with only part of its dataset mounted.
 * @public
 */
export function cardPositionAttributes(
  setSize: number,
  rowIndex: number,
  partial: boolean
): { "aria-posinset"?: number; "aria-setsize"?: number } {
  return {
    "aria-posinset": partial ? rowIndex + 1 : undefined,
    "aria-setsize": partial ? setSize : undefined,
  };
}

/**
 * The sort levels a table announces: those on a column it has. A link or a
 * saved view can still name a column that is gone, which sorts nothing.
 *
 * @internal
 */
export function announcedSortLevels(
  columns: readonly { readonly key: string }[],
  levels: readonly SortLevel[] | undefined
): readonly SortLevel[] | undefined {
  return levels?.filter(({ key }) =>
    columns.some((column) => column.key === key)
  );
}

/**
 * The column name a sort announcement speaks: the string header, else the
 * key, else nothing.
 *
 * @public
 */
export function sortedColumnName(
  columns: readonly { readonly key: string; readonly header?: unknown }[],
  key: string | undefined
): string | undefined {
  const column = columns.find((candidate) => candidate.key === key);
  return typeof column?.header === "string" ? column.header : column?.key;
}
