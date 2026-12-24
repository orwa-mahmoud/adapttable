import {
  type ColumnMetadata,
  type ExtraFilters,
  type FrontendEngineFactory,
  type QueryFilterGroup,
  type ResolvedPaginationMode,
  type SortableValue,
  type TableSource,
} from "@adapttable/core";
import {
  type CachedSnapshot,
  cachedSnapshot,
  commitRowRekeys,
  createFrontendSourceWith,
  sourceViewKey,
} from "@adapttable/core/binding";
import { createBasicTableEngine } from "@adapttable/core/engine";
import {
  computed,
  type MaybeRefOrGetter,
  type ShallowRef,
  toValue,
  watch,
} from "vue";

import {
  type MaybeRefOrGetterOptional,
  requireScope,
  useScopeActivity,
} from "../store";
import {
  type TableUrlActions,
  type TableUrlState,
  useTableUrlStateFor,
  type UseTableUrlStateOptions,
} from "../url/useTableUrlState";
import {
  type SourceViewportOptions,
  useSourceMode,
  useSourceSnapshot,
} from "./sourceLifecycle";
import { SOURCE_ROWS } from "./sourceRows";

/** Inputs for the frontend source. Callback functions are never getters. @public */
export interface UseFrontendDataOptions<TRow>
  extends UseTableUrlStateOptions, SourceViewportOptions {
  readonly data: MaybeRefOrGetter<readonly TRow[]>;
  readonly columns?: MaybeRefOrGetterOptional<readonly ColumnMetadata<TRow>[]>;
  readonly getRowId?: (row: TRow) => string;
  readonly getSearchText?: (row: TRow) => string;
  readonly getSortValue?: (row: TRow, columnKey: string) => SortableValue;
  readonly filterFn?: (row: TRow, extra: ExtraFilters) => boolean;
  readonly filterTreeFn?: (row: TRow, tree: QueryFilterGroup) => boolean;
  readonly filterKey?: MaybeRefOrGetterOptional<string | number>;
  readonly locale?: MaybeRefOrGetterOptional<string>;
  readonly error?: MaybeRefOrGetterOptional<Error | null>;
  readonly refetch?: () => Promise<unknown> | void;
  readonly isFetching?: MaybeRefOrGetterOptional<boolean>;
  readonly isLoading?: MaybeRefOrGetterOptional<boolean>;
  /**
   * Evaluator for this table's engine. Defaults to the basic one. Grouping
   * passes the full evaluator. This is a factory, not a getter: pass a new
   * options object when it changes.
   */
  readonly createEngine?: FrontendEngineFactory<TRow>;
}

/** A shallow, readonly source snapshot over the host-owned array. @public */
export type FrontendDataState<TRow> = Readonly<ShallowRef<TableSource<TRow>>>;

/**
 * Search, filter, sort and page through the neutral frontend engine.
 * Pass a whole-options getter to replace callbacks; callback fields themselves
 * are ordinary callbacks, including zero-argument refetch.
 *
 * The basic evaluator filters, sorts, and searches. A grouping feature
 * supplies the full evaluator, which is what the grouping projection reads.
 * Replacing that evaluator discards the pending candidate and replays the
 * view onto the new engine. The snapshot publishes only while this scope is
 * active.
 * @public
 */
export function useFrontendData<TRow>(
  input: MaybeRefOrGetter<UseFrontendDataOptions<TRow>>
): FrontendDataState<TRow> {
  requireScope("useFrontendData");
  return useFrontendDataWith(input, useTableUrlStateFor);
}

/**
 * The frontend tier over whichever view state `useViewState` holds: the URL
 * for `useFrontendData`, memory for `useLocalFrontendData`.
 *
 * @param input - The data and its view options.
 * @param useViewState - The composable that holds the page, sort, search and
 *   filters.
 * @returns The table source state and its actions.
 */
export function useFrontendDataWith<TRow>(
  input: MaybeRefOrGetter<UseFrontendDataOptions<TRow>>,
  useViewState: (
    options: MaybeRefOrGetter<UseTableUrlStateOptions>,
    paginationMode: MaybeRefOrGetter<ResolvedPaginationMode>
  ) => TableUrlState
): FrontendDataState<TRow> {
  const options = computed(() => toValue(input));
  const mode = useSourceMode(options);
  const active = useScopeActivity();
  const factoryOf = (): FrontendEngineFactory<TRow> =>
    options.value.createEngine ?? createBasicTableEngine;
  const source = createFrontendSourceWith(factoryOf());
  const commit = (): void => {
    if (active.value && source.engineFactory === factoryOf()) source.commit();
  };
  const { state, ...viewActions } = useViewState(options, mode);
  const actions = committedActions(viewActions, commit);
  const fetchNextPage = (): void => {
    if (!active.value) return;
    const current = snapshot.value;
    if (current.hasNextPage) actions.setPage(current.page + 1);
  };
  const refetch = (): Promise<unknown> | void => {
    if (active.value) return options.value.refetch?.();
  };
  const held = { current: null as CachedSnapshot<TableSource<TRow>> | null };
  // A patched array's rekeys move the table's selection, pins and drafts as
  // the data arrives. Watching before the snapshot exists puts this ahead of
  // every reader of the rows, so an open editor finds its row under the new id.
  watch(
    () => toValue(options.value.data),
    (data, previous) => {
      const { store } = options.value;
      if (store) commitRowRekeys(store, previous, data);
    },
    { flush: "sync" }
  );
  const snapshot = useSourceSnapshot((): TableSource<TRow> => {
    const value = options.value;
    const view = state.value;
    const data = toValue(value.data);
    const columns = toValue(value.columns);
    const filterKey = toValue(value.filterKey);
    const locale = toValue(value.locale);
    const factory = factoryOf();
    const isLoading = toValue(value.isLoading) ?? false;
    const isFetching = toValue(value.isFetching) ?? false;
    const error = toValue(value.error) ?? null;
    const nextRefetch = value.refetch ? refetch : undefined;
    const frame = cachedSnapshot(
      held,
      [
        data,
        columns,
        value.getRowId,
        value.getSearchText,
        value.getSortValue,
        value.filterFn,
        value.filterTreeFn,
        filterKey,
        locale,
        mode.value,
        factory,
      ],
      sourceViewKey(view),
      () => {
        // Synchronous so grouping, which reads this snapshot, sees the
        // evaluator it asked for. The snapshot publishes only from the
        // live scope.
        if (source.engineFactory !== factory) source.replaceEngine(factory);
        const frame = source.update(
          {
            data,
            columns,
            getRowId: value.getRowId,
            getSearchText: value.getSearchText,
            getSortValue: value.getSortValue,
            filterFn: value.filterFn,
            filterTreeFn: value.filterTreeFn,
            filterKey,
            locale,
            paginationMode: mode.value,
          },
          view
        );
        return {
          ...view,
          ...actions,
          [SOURCE_ROWS]: data,
          rows: frame.rows,
          allFilteredRows: frame.allFilteredRows,
          allSearchedRows: frame.allSearchedRows,
          total: frame.total,
          page: frame.page,
          hasNextPage: frame.hasNextPage,
          fetchNextPage,
          isLoading,
          isFetching,
          isFetchingNextPage: false,
          error,
          refetch: nextRefetch,
          paginationMode: mode.value,
          tableEngine: source.engine,
        };
      }
    );
    if (
      frame.isLoading === isLoading &&
      frame.isFetching === isFetching &&
      frame.error === error &&
      frame.refetch === nextRefetch
    ) {
      return frame;
    }
    const published = {
      ...frame,
      isLoading,
      isFetching,
      error,
      refetch: nextRefetch,
    };
    if (held.current) held.current = { ...held.current, snapshot: published };
    return published;
  }, commit);
  return snapshot;
}

/**
 * The view's actions, each publishing the engine it changed before it returns:
 * the engine's rows and revisions are read right after an action, while the
 * scope's own commit waits for the next flush. That one then finds nothing
 * left to publish, so a change is told once.
 */
function committedActions(
  view: TableUrlActions,
  commit: () => void
): TableUrlActions {
  const committed =
    <TArgs extends unknown[]>(action: (...args: TArgs) => void) =>
    (...args: TArgs): void => {
      action(...args);
      commit();
    };
  return {
    setPage: committed(view.setPage),
    setLimit: committed(view.setLimit),
    setSort: committed(view.setSort),
    setGroupBy: committed(view.setGroupBy),
    initializeGroupBy: committed(view.initializeGroupBy),
    setGroupAggregateOverrides: committed(view.setGroupAggregateOverrides),
    toggleSortLevel: committed(view.toggleSortLevel),
    setSearch: committed(view.setSearch),
    setExtra: committed(view.setExtra),
    setExtras: committed(view.setExtras),
    setFilterTree: committed(view.setFilterTree),
    clearExtras: committed(view.clearExtras),
    clearAll: committed(view.clearAll),
  };
}
