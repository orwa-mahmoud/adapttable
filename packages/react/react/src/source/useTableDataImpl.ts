import {
  type ExtraFilters,
  type FeatureHostState,
  type FilterDef,
  type FilterEngine,
  type FilterRuntime,
  type FilterTypeSpec,
  type PaginationMode,
  type SortableValue,
  type TableSource,
} from "@adapttable/core";
import {
  activeTierValue,
  commitRowRekeys,
  createTableData,
  isDeclarativeFilters,
  type TableData,
  type TableDataPlan,
  tierRows,
  type UseTableDataResult,
} from "@adapttable/core/binding";
import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import type { ColumnDef } from "../columnDef";
import { resolveColumns } from "../columns/resolveColumns";
import type { UseTableUrlStateOptions } from "../url/useTableUrlState";
import { sourceRowsOf } from "./sourceRows";
import type { UseFrontendDataOptions } from "./useFrontendData";
import type { TableQuery } from "./useServerData";
export type { UseServerDataOptions } from "./useServerData";
export type { UseTableDataResult } from "@adapttable/core/binding";

/**
 * Options for {@link useTableData}.
 *
 * @public
 */
export interface UseTableDataOptions<TRow> extends Pick<
  UseTableUrlStateOptions,
  "urlAdapter" | "urlSync" | "defaults" | "urlKey" | "store"
> {
  /**
   * A prebuilt source, used as-is: a server source (`useServerData`), a
   * query-library source (`useQuerySource`) or any other `TableSource`.
   */
  source?: TableSource<TRow>;
  /** Frontend tier: every row; the table filters, sorts and pages them. */
  data?: readonly TRow[];
  /** Frontend tier: the rows are still loading. */
  loading?: boolean;
  /** Forwarded error. */
  error?: Error | null;
  /**
   * Frontend tier: told of each committed change to page, page size, search,
   * sort and filters, never of the mount. The table keeps processing `data`.
   */
  onViewChange?: TableQueryHandler;
  /** Columns — their `filter` shorthands feed the runtime. */
  columns: readonly ColumnDef<TRow>[];
  /** Table-level filters: declarative array, or JSX for a hand-drawn form. */
  filters?: readonly FilterDef<TRow>[] | ReactNode;
  /**
   * Extra or replacement filter types merged onto the built-in registry.
   * A spec whose `type` matches a built-in replaces it.
   */
  filterTypes?: readonly FilterTypeSpec[];
  /** Extra client-side predicate AND-ed with the declarative ones. */
  filterFn?: (row: TRow, extra: ExtraFilters) => boolean;
  /**
   * Pagination mode (defaults to `"auto"`). A server source that was given a
   * mode of its own keeps it.
   */
  paginationMode?: PaginationMode;
  /**
   * Resolve `paginationMode="auto"` as the mobile layout (infinite scroll).
   * The table passes its own `forceMobile`, so the server render and the
   * first client render agree.
   */
  forceMobile?: boolean;
  /**
   * The width, in pixels, at or below which `paginationMode="auto"` resolves
   * to infinite scroll. Defaults to 768. Pass the table's `mobileBreakpoint`
   * so the mode follows the same rule as the card layout.
   */
  mobileBreakpoint?: number;
  /** Frontend tier: searchable-text projector. */
  getSearchText?: (row: TRow) => string;
  /** Frontend tier: sort-value resolver. */
  getSortValue?: (row: TRow, columnKey: string) => SortableValue;
  /** Active locale — drives per-column `i18n` path resolution. */
  locale?: string;
  /** The host of THIS table — filter-type plugins resolve from here. */
  featureHost?: FeatureHostState;
}

/**
 * The consolidated query, and the abort signal for the request it starts.
 *
 * Written out rather than indexed off `UseServerDataOptions<TRow>`: the query
 * does not mention the row type, and a generic indexed access forces the
 * declaration emitter to inline this shape into every type that reaches it —
 * which it does under a renamed type parameter it never declares.
 *
 * @public
 */
export type TableQueryHandler = (
  query: TableQuery,
  info: { signal: AbortSignal; key: string }
) => void | Promise<void>;

/**
 * What the frontend tier is given. Inert while the table reads a source.
 *
 * The frontend hook is called on every render, so while a source serves the
 * rows it receives no rows and no URL. The facade itself stays.
 */
function frontendTierInput<TRow>(input: {
  active: boolean;
  urlSync: boolean | undefined;
  data: readonly TRow[] | undefined;
  runtime: FilterRuntime<TRow>;
  filterTreeFn: TableDataPlan<TRow>["filterTreeFn"];
  loading: boolean | undefined;
}) {
  const { runtime } = input;
  return {
    active: input.active,
    urlSync: activeTierValue(input.active, input.urlSync, false),
    data: tierRows(input.active, input.data),
    filterTreeFn: input.filterTreeFn,
    arrayExtraKeys: runtime.arrayExtraKeys,
    numberExtraKeys: runtime.numberExtraKeys,
    isLoading: activeTierValue(input.active, input.loading, undefined),
  };
}

/**
 * The table's data, over the rows hook its caller gives: `useFrontendData`
 * keeps the view in the URL, `useTableRows` where the table keeps it.
 */
export function useTableDataWithEngine<TRow>(
  options: UseTableDataOptions<TRow>,
  engine: FilterEngine | undefined,
  useRows: (options: UseFrontendDataOptions<TRow>) => TableSource<TRow>
): UseTableDataResult<TRow> {
  const {
    source,
    data,
    loading,
    error,
    onViewChange,
    columns,
    filters,
    filterTypes,
    filterFn,
    paginationMode,
    forceMobile,
    mobileBreakpoint,
    getSearchText,
    getSortValue,
    locale,
    featureHost,
    store,
    ...urlOptions
  } = options;

  const [controller] = useState<TableData<TRow>>(createTableData);
  // A filter's own option list landing re-renders through here.
  useSyncExternalStore(
    controller.subscribe,
    controller.revision,
    controller.revision
  );
  const plan = controller.plan({
    engine,
    source,
    data,
    onViewChange,
    columns,
    declaredFilters: isDeclarativeFilters(filters) ? filters : undefined,
    filterTypes,
    featureHost,
    locale,
    filterFn,
  });
  const { tier, runtime, filterFn: combinedFilterFn } = plan;

  useEffect(() => controller.loadOptions(), [controller, runtime.defs]);

  const resolvedColumns = useMemo(
    () => resolveColumns(columns, locale),
    [columns, locale]
  );
  const frontend = useRows({
    ...urlOptions,
    // Only the active tier keeps its view state in the table's store; the
    // idle one keeps its own.
    store: tier === "frontend" ? store : undefined,
    ...frontendTierInput<TRow>({
      active: tier === "frontend",
      urlSync: urlOptions.urlSync,
      data,
      runtime,
      filterTreeFn: plan.filterTreeFn,
      loading,
    }),
    columns: resolvedColumns,
    filterFn: combinedFilterFn,
    filterKey: plan.filterKey,
    locale,
    paginationMode,
    forceMobile,
    mobileBreakpoint,
    getSearchText,
    getSortValue,
    error,
  });
  // A source the app built has no way to this table's store: the rekeys its
  // rows carry move the selection, pins and drafts from this table instead.
  const givenRows = source && sourceRowsOf(source);
  const committedRows = useRef<readonly TRow[] | undefined>(undefined);
  useLayoutEffect(() => {
    if (store && givenRows)
      commitRowRekeys(store, committedRows.current, givenRows);
    committedRows.current = givenRows;
  }, [store, givenRows]);
  const resolved = source ?? frontend;
  // Before the source's first query leaves: a child's layout effects run
  // ahead of the effect that sends it.
  const requestMode = source?.requestPaginationMode;
  const askedMode =
    paginationMode === undefined ? undefined : frontend.paginationMode;
  useLayoutEffect(() => {
    requestMode?.(askedMode);
  }, [requestMode, askedMode]);
  const sourced = controller.finish({ resolved, frontend });
  // Once React accepts the render: tell a frontend table's `onViewChange`
  // about a change.
  useEffect(() => {
    controller.commit();
  });
  useEffect(() => controller.dispose, [controller]);

  return useMemo(() => ({ source: sourced, runtime }), [sourced, runtime]);
}
