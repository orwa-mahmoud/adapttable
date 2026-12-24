import {
  type ExtraFilters,
  type FrontendEngineFactory,
  type PaginationMode,
  type QueryFilterGroup,
  type ResolvedPaginationMode,
  type SortableValue,
  type TableSource,
} from "@adapttable/core";
import { createBasicTableEngine } from "@adapttable/core/engine";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";

import type { ColumnDef } from "../columnDef";
import { useFeatureState } from "../features/featureState";
import { FRONTEND_ROW_MODEL } from "../features/rowModelKey";
import { useIsMobile } from "../hooks/useIsMobile";
import {
  useTableUrlStateFor,
  type UseTableUrlStateOptions,
  type UseTableUrlStateResult,
} from "../url/useTableUrlState";
import {
  type FrameHold,
  markFrameCommitted,
  sourceViewKey,
  takeRetainedFrame,
} from "./retainedFrame";
import { sourceOf } from "./sourceRows";

export { defaultFrontendRowId, defaultSearchText } from "@adapttable/core";

import {
  commitRowRekeys,
  createFrontendSourceWith,
  type FrontendSource,
  resolvePaginationMode,
} from "@adapttable/core/binding";

/**
 * Options for {@link useFrontendData}.
 *
 * @public
 */
export interface UseFrontendDataOptions<TRow> extends Pick<
  UseTableUrlStateOptions,
  | "urlAdapter"
  | "urlSync"
  | "defaults"
  | "numberExtraKeys"
  | "arrayExtraKeys"
  | "urlKey"
  | "store"
> {
  /** The source array. Filtered / sorted / sliced internally by state. */
  data: readonly TRow[];
  /**
   * How a row's id is derived — the same function `applyRowPatches`
   * used. Defaults to `String(row.id)` when the row has an `id`.
   */
  getRowId?: (row: TRow) => string;
  /**
   * Project a row to its searchable text. Defaults to a flatten of the
   * row's own values; override to reach nested fields.
   */
  getSearchText?: (row: TRow) => string;
  /**
   * Resolve a row's sort value for a column key. Falls back to the
   * matching column's `sortValue`.
   */
  getSortValue?: (row: TRow, columnKey: string) => SortableValue;
  /** Columns — read for per-column `sortValue` when sorting. */
  columns?: readonly ColumnDef<TRow>[];
  /**
   * Client-side filter predicate applied after search. Receives the active
   * `extra` filter bag (driven by the filter drawer's `setExtra` calls), so a
   * filter UI filters the rows with no extra wiring. Omit for no filtering.
   */
  filterFn?: (row: TRow, extra: ExtraFilters) => boolean;
  /**
   * Evaluate the URL's AND/OR filter tree against a row. Omit and the
   * tree is stored but not applied (server tiers send it instead).
   */
  filterTreeFn?: (row: TRow, tree: QueryFilterGroup) => boolean;
  /** Re-evaluate unchanged rows when the filter predicates' meaning changes. */
  filterKey?: string | number;
  /** Pagination mode. Defaults to `"auto"` (mobile → infinite). */
  paginationMode?: PaginationMode;
  /** Forwarded error to display (e.g. from a query that produced `data`). */
  error?: Error | null;
  /** Forwarded refetch. */
  refetch?: () => Promise<unknown> | void;
  /** Forwarded fetching flag. */
  isFetching?: boolean;
  /** Forwarded loading flag. */
  isLoading?: boolean;
  /**
   * Active locale tag. Sorting reads each column's `i18n` path for it, the
   * same path its cells and filters read.
   */
  locale?: string;
  /**
   * Force the resolved mobile state instead of using a media query.
   * Primarily a testing/SSR seam.
   */
  forceMobile?: boolean;
  /**
   * The width, in pixels, at or below which `paginationMode="auto"` resolves
   * to infinite scroll. Defaults to 768. Pass the table's `mobileBreakpoint`
   * so the mode follows the same rule as the card layout.
   */
  mobileBreakpoint?: number;
  /**
   * Evaluator for this table's engine. Defaults to the basic one. Grouping
   * passes the full evaluator; a headless caller can pass it the same way.
   */
  createEngine?: FrontendEngineFactory<TRow>;
  /**
   * When `false`, the source stays mounted but a repeat of the same inputs
   * does not refresh it. The first inactive render still applies what it is
   * given, so the shell can hand it an empty row list and release the
   * previous cache. Defaults to active.
   */
  active?: boolean;
}

/**
 * In-memory `TableSource`: reads URL/local state and filters, sorts,
 * and slices a caller-supplied array. The mirror of `useQuerySource` —
 * the table cannot tell which produced it.
 *
 * The basic evaluator filters, sorts, and searches. A grouping feature
 * supplies the full evaluator, which keeps the patch log's one-row path.
 * Spreading a patched array drops the log and rebuilds either way.
 *
 * @typeParam TRow - The row item type.
 * @param options - See {@link UseFrontendDataOptions}.
 * @returns A `TableSource` over the in-memory data.
 *
 * @public
 */
export function useFrontendData<TRow>(
  options: UseFrontendDataOptions<TRow>
): TableSource<TRow> {
  const resolvedMode = useFrontendPagination(options);
  const state = useTableUrlStateFor(options, resolvedMode);
  return useFrontendTier(options, state, resolvedMode);
}

/**
 * Whether the rows page or scroll, from the options and the screen.
 *
 * @param options - The pagination mode and what counts as a phone.
 * @returns The resolved mode, for the view state and the frontend tier.
 */
export function useFrontendPagination({
  paginationMode = "auto",
  forceMobile,
  mobileBreakpoint,
}: Pick<
  UseFrontendDataOptions<never>,
  "paginationMode" | "forceMobile" | "mobileBreakpoint"
>): ResolvedPaginationMode {
  const mediaMobile = useIsMobile(mobileBreakpoint);
  return resolvePaginationMode(paginationMode, forceMobile ?? mediaMobile);
}

/**
 * The frontend tier over a view state its caller holds: the URL for
 * `useFrontendData`, memory for `useLocalFrontendData`.
 *
 * The React Compiler leaves this hook as it is. It moves the source's engine
 * in step with the render and remembers in a ref which frame React committed,
 * so the refresh has to run on every render that asks for it.
 *
 * @param options - The data and its view options.
 * @param state - The page, sort, search and filters.
 * @param resolvedMode - From {@link useFrontendPagination}.
 * @returns A `TableSource` over the in-memory data.
 */
export function useFrontendTier<TRow>(
  options: UseFrontendDataOptions<TRow>,
  state: UseTableUrlStateResult,
  resolvedMode: ResolvedPaginationMode
): TableSource<TRow> {
  // The source is created once. An active render, and the first inactive
  // render, apply this render's inputs; a later render of those same inputs
  // does not.
  const {
    data,
    getRowId,
    getSearchText,
    getSortValue,
    columns,
    filterFn,
    filterTreeFn,
    filterKey,
    error = null,
    refetch,
    isFetching = false,
    isLoading = false,
    locale,
    createEngine: requestedEngine,
    active: activeOption = true,
    store,
  } = options;
  const publishedEngine = useFeatureState(FRONTEND_ROW_MODEL) as
    FrontendEngineFactory<TRow> | undefined;
  const createEngine =
    requestedEngine ?? publishedEngine ?? createBasicTableEngine;

  const { limit, search, sortBy, sortDir, groupBy } = state;

  const [source] = useState<FrontendSource<TRow>>(() =>
    createFrontendSourceWith(createEngine)
  );
  const [modelEpoch, setModelEpoch] = useState(0);
  const held = useRef<FrameHold<
    ReturnType<FrontendSource<TRow>["update"]>
  > | null>(null);
  // The frame is read from the engine's candidate; the committed engine — the
  // one an agent or a second component holds — stays on the table that is on
  // screen until React accepts this render, which is where it is published.
  // A repeat of inputs already committed skips that work. Deactivation still
  // runs once, so the empty row list replaces the previous cache.
  const { frame, skipped } = takeRetainedFrame(
    held,
    [
      activeOption,
      modelEpoch,
      data,
      columns,
      filterKey,
      getRowId,
      getSearchText,
      getSortValue,
      filterFn,
      filterTreeFn,
      locale,
      resolvedMode,
    ],
    sourceViewKey(state),
    () =>
      source.update(
        {
          data,
          getRowId,
          getSearchText,
          getSortValue,
          columns,
          filterFn,
          filterTreeFn,
          filterKey,
          locale,
          paginationMode: resolvedMode,
        },
        state
      )
  );
  // A feature composed later brings another engine. It is swapped once React
  // accepts the render, so the rows are read from it in one more render.
  useLayoutEffect(() => {
    if (source.engineFactory === createEngine) return;
    source.replaceEngine(createEngine);
    held.current = null;
    setModelEpoch((epoch) => epoch + 1);
  }, [source, createEngine]);
  // The data last committed, so a patched array's rekeys move the table's
  // selection, pins and drafts in the same commit.
  const committedData = useRef<readonly TRow[] | undefined>(undefined);
  useLayoutEffect(() => {
    if (source.engineFactory !== createEngine || skipped) return;
    source.commit();
    markFrameCommitted(held);
    if (store) commitRowRekeys(store, committedData.current, data);
    committedData.current = data;
  });

  const { page: safePage, total, hasNextPage } = frame;
  const setStatePage = state.setPage;
  const fetchNextPage = useCallback(() => {
    if (hasNextPage) setStatePage(safePage + 1);
  }, [hasNextPage, safePage, setStatePage]);

  const { rows, allFilteredRows, allSearchedRows } = frame;
  const {
    defaultLimit,
    groupAggregateOverrides,
    extra,
    filterTree,
    setPage,
    setLimit,
    setSort,
    setGroupBy,
    initializeGroupBy,
    setGroupAggregateOverrides,
    sortLevels,
    toggleSortLevel,
    setSearch,
    setExtra,
    setExtras,
    setFilterTree,
    clearExtras,
    clearAll,
  } = state;
  const tableEngine = source.engine;
  // One object while nothing in it changes, so a host that re-renders for
  // its own state hands the table the same source.
  return useMemo(
    () =>
      sourceOf(data, {
        rows,
        allFilteredRows,
        allSearchedRows,
        total,
        isLoading,
        isFetching,
        isFetchingNextPage: false,
        hasNextPage,
        fetchNextPage,
        error,
        refetch,
        paginationMode: resolvedMode,
        page: safePage,
        limit,
        defaultLimit,
        search,
        sortBy,
        sortDir,
        groupBy,
        groupAggregateOverrides,
        extra,
        filterTree,
        setPage,
        setLimit,
        setSort,
        setGroupBy,
        initializeGroupBy,
        setGroupAggregateOverrides,
        sortLevels,
        toggleSortLevel,
        setSearch,
        setExtra,
        setExtras,
        setFilterTree,
        clearExtras,
        clearAll,
        tableEngine,
      }),
    [
      data,
      rows,
      allFilteredRows,
      allSearchedRows,
      total,
      isLoading,
      isFetching,
      hasNextPage,
      fetchNextPage,
      error,
      refetch,
      resolvedMode,
      safePage,
      limit,
      defaultLimit,
      search,
      sortBy,
      sortDir,
      groupBy,
      groupAggregateOverrides,
      extra,
      filterTree,
      setPage,
      setLimit,
      setSort,
      setGroupBy,
      initializeGroupBy,
      setGroupAggregateOverrides,
      sortLevels,
      toggleSortLevel,
      setSearch,
      setExtra,
      setExtras,
      setFilterTree,
      clearExtras,
      clearAll,
      tableEngine,
    ]
  );
}
