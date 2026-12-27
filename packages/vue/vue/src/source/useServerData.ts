import {
  type ColumnMetadata,
  type FacetMap,
  type QueryAggregate,
  type QuerySupport,
  sourceCapabilities,
  type TableQuery,
  type TableSource,
} from "@adapttable/core";
import {
  type CachedSnapshot,
  createLazyServerSource,
  sameItems,
  sourceViewKey,
} from "@adapttable/core/binding";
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
  useExternalStore,
  useScopeActivity,
} from "../store";
import {
  useTableUrlStateFor,
  type UseTableUrlStateOptions,
} from "../url/useTableUrlState";
import { useHostRows } from "./hostRows";
import {
  type SourceViewportOptions,
  useServerSourceMode,
  useSourceSnapshot,
} from "./sourceLifecycle";
import { SOURCE_ROWS, type SourceRows } from "./sourceRows";

/** Request metadata supplied by the neutral server source. @public */
export interface TableQueryInfo {
  readonly signal: AbortSignal;
  readonly key: string;
}
/** The host performs the request and publishes its answer. @public */
export type TableQueryHandler = (
  query: TableQuery,
  info: TableQueryInfo
) => void | Promise<void>;

/** Inputs for the controlled server tier. @public */
export interface UseServerDataOptions<TRow>
  extends UseTableUrlStateOptions, SourceViewportOptions {
  readonly rows: MaybeRefOrGetter<readonly TRow[]>;
  readonly total: MaybeRefOrGetter<number>;
  readonly nextCursor?: MaybeRefOrGetterOptional<string | null>;
  readonly loading?: MaybeRefOrGetterOptional<boolean>;
  readonly error?: MaybeRefOrGetterOptional<Error | null>;
  readonly supports?: MaybeRefOrGetterOptional<QuerySupport>;
  readonly aggregates?: MaybeRefOrGetterOptional<readonly QueryAggregate[]>;
  readonly columns?: MaybeRefOrGetterOptional<readonly ColumnMetadata<TRow>[]>;
  /** Attributes aggregate metadata. The host must discard late aborted replies. */
  readonly responseKey?: MaybeRefOrGetterOptional<string>;
  readonly expandedIds?: MaybeRefOrGetterOptional<readonly string[]>;
  readonly facetKeys?: MaybeRefOrGetterOptional<readonly string[]>;
  readonly facets?: MaybeRefOrGetterOptional<FacetMap>;
  readonly onQueryChange?: TableQueryHandler;
}

/** A shallow, readonly server-source snapshot. @public */
export type ServerDataState<TRow> = Readonly<ShallowRef<TableSource<TRow>>>;

/**
 * Adapt the neutral server tier, retaining its abort, cursor, append and
 * aggregate rules. Requests start after mount, stop on deactivation/unmount,
 * and resume against current inputs. The host always owns its returned rows.
 * The tier's engine loads on first use while the first query goes out; a
 * query that asks for aggregates is sent once the engine is in place.
 * @public
 */
export function useServerData<TRow>(
  input: MaybeRefOrGetter<UseServerDataOptions<TRow>>
): ServerDataState<TRow> {
  return useServerTier(input, () => true);
}

/**
 * {@link useServerData} for a table that holds a server tier whatever tier it
 * is on: the engine loads only while `serving` says the table is on it.
 */
export function useServerTier<TRow>(
  input: MaybeRefOrGetter<UseServerDataOptions<TRow>>,
  serving: () => boolean
): ServerDataState<TRow> {
  requireScope("useServerData");
  const options = computed(() => toValue(input));
  const hostRows = useHostRows(() => toValue(options.value.rows));
  const { mode, request, settle } = useServerSourceMode(options);
  const { state, ...actions } = useTableUrlStateFor(options, mode);
  const active = useScopeActivity();
  const source = createLazyServerSource<TRow>();
  const revision = useExternalStore({
    getSnapshot: source.revision,
    subscribe: source.subscribe,
  });
  // A failed engine load reaches the component's error handling from a watch
  // callback; the snapshot keeps the last frame instead of throwing on read.
  watch(revision, source.throwIfFailed);
  const fetchNextPage = (): void => {
    if (active.value) source.fetchNextPage();
  };
  const refetch = (): Promise<unknown> | void => {
    if (active.value) return source.refetch();
  };
  const held = {
    current: null as
      (CachedSnapshot<TableSource<TRow>> & { revision: number }) | null,
  };
  return useSourceSnapshot(
    (): TableSource<TRow> => {
      const revisionValue = toValue(revision);
      const value = options.value;
      const view = state.value;
      const supports = toValue(value.supports);
      const aggregates = toValue(value.aggregates);
      const loading = toValue(value.loading) ?? false;
      const error = toValue(value.error) ?? null;
      const total = toValue(value.total);
      const rows = hostRows.value;
      const facets = toValue(value.facets);
      if (serving()) source.load();
      const previous = held.current;
      if (previous && source.phase() === "failed") return previous.snapshot;
      const identity = [
        // The engine landing, or failing to, replaces the pending frame.
        source.phase(),
        rows,
        total,
        toValue(value.nextCursor) ?? null,
        loading,
        error,
        mode.value,
        request.value,
        supports,
        aggregates,
        toValue(value.columns),
        toValue(value.responseKey),
        toValue(value.expandedIds),
        toValue(value.facetKeys),
        value.onQueryChange,
        facets,
      ];
      const viewKey = sourceViewKey(view);
      // The engine bumps its revision when what it answers changed with no
      // input changing: a recorded cursor, an appended page, a refetch.
      if (
        previous?.revision === revisionValue &&
        previous.viewKey === viewKey &&
        sameItems(previous.identity, identity)
      ) {
        return previous.snapshot;
      }
      const frame = source.update(
        {
          rows,
          total,
          nextCursor: toValue(value.nextCursor),
          loading,
          error,
          paginationMode: mode.value,
          supports,
          aggregates,
          columns: toValue(value.columns),
          responseKey: toValue(value.responseKey),
          expandedIds: toValue(value.expandedIds),
          facetKeys: toValue(value.facetKeys),
          onQueryChange: value.onQueryChange,
        },
        { ...view, setPage: actions.setPage }
      );
      const snapshot: TableSource<TRow> & SourceRows<TRow> = {
        ...view,
        ...actions,
        [SOURCE_ROWS]: rows,
        rows: frame.rows,
        total,
        pageCount: frame.pageCount,
        groupAggregations: frame.groupAggregations,
        queryAggregates: aggregates,
        aggregateOperations: supports?.aggregateOperations,
        honorsAggregates:
          Boolean(supports?.aggregates) ||
          Boolean(supports?.aggregateOperations),
        // The groups arrive with the answer; that they will is said before it.
        capabilities: supports?.grouping
          ? sourceCapabilities({ total }, supports)
          : undefined,
        facets,
        isLoading: frame.isLoading,
        isFetching: loading,
        isFetchingNextPage: frame.isFetchingNextPage,
        hasNextPage: frame.hasNextPage,
        error,
        paginationMode: mode.value,
        requestPaginationMode: request.value,
        setPage: source.setPage,
        fetchNextPage,
        refetch,
      };
      held.current = { identity, viewKey, snapshot, revision: revisionValue };
      return snapshot;
    },
    () => {
      if (settle(state.value.page, actions.setPage)) source.commit();
    },
    source.dispose
  );
}
