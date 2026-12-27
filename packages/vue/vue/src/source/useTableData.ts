/**
 * The headless data tier: a supplied source, or the table's own rows paged,
 * sorted, searched and filtered on the frontend, with the declarative-filter
 * runtime every tier shares.
 */
import type {
  ExtraFilters,
  FilterDef,
  FilterEngine,
  FilterRuntime,
  FilterTypeSpec,
  FrontendEngineFactory,
  SortableValue,
  TableSource,
} from "@adapttable/core";
import {
  createTableData,
  type FeatureHostState,
  FILTER_ENGINE_IMPL,
  INACTIVE_TIER_ROWS,
  tierRows,
} from "@adapttable/core/binding";
import {
  computed,
  type ComputedRef,
  type MaybeRefOrGetter,
  onScopeDispose,
  shallowRef,
  toValue,
  watch,
} from "vue";

import { type ColumnInput, flattenColumns } from "../columnDef";
import { type MaybeRefOrGetterOptional, useExternalStore } from "../store";
import type { UseTableUrlStateOptions } from "../url/useTableUrlState";
import { useHostRows } from "./hostRows";
import {
  type SourceViewportOptions,
  useRequestedPaginationMode,
} from "./sourceLifecycle";
import { useFrontendData } from "./useFrontendData";
import type { TableQueryHandler } from "./useServerData";

/**
 * Inputs for {@link useTableData}. Pass `source` for a tier that serves its
 * own rows, or `data` for rows the table pages, sorts and filters itself.
 *
 * @public
 */
export interface UseTableDataOptions<TRow>
  extends
    Pick<
      UseTableUrlStateOptions,
      "urlAdapter" | "urlSync" | "defaults" | "urlKey"
    >,
    SourceViewportOptions {
  /** A prebuilt source: `useServerData`'s, `useQuerySource`'s, or any `TableSource`. */
  readonly source?: MaybeRefOrGetterOptional<TableSource<TRow>>;
  /** Every row; the table pages, sorts and filters them itself. */
  readonly data?: MaybeRefOrGetterOptional<readonly TRow[]>;
  /** Frontend tier: the rows are still loading. */
  readonly loading?: MaybeRefOrGetterOptional<boolean>;
  /** A failure to show. */
  readonly error?: MaybeRefOrGetterOptional<Error | null>;
  /** Frontend tier: told of each committed change to the view, never of the mount. */
  readonly onViewChange?: TableQueryHandler;
  /** Columns; their `filter` shorthands feed the runtime. */
  readonly columns: MaybeRefOrGetter<readonly ColumnInput<TRow>[]>;
  /** The filter engine that builds the declared filters. Defaults to the built-in one. */
  readonly engine?: FilterEngine;
  /** Table-level declarative filters. */
  readonly filters?: readonly FilterDef<TRow>[];
  /** Extra or replacement filter types merged onto the built-in registry. */
  readonly filterTypes?: readonly FilterTypeSpec[];
  /** Extra client-side predicate AND-ed with the declarative ones. */
  readonly filterFn?: (row: TRow, extra: ExtraFilters) => boolean;
  /** How a row's id is derived, for the frontend tier. */
  readonly getRowId?: (row: TRow) => string;
  /** Frontend tier: a row's searchable text. */
  readonly getSearchText?: (row: TRow) => string;
  /** Frontend tier: a cell's sort value, overriding the column's own. */
  readonly getSortValue?: (row: TRow, columnKey: string) => SortableValue;
  /** Active locale for `i18n` column paths. */
  readonly locale?: MaybeRefOrGetterOptional<string>;
  /** The host of this table; filter-type plugins resolve from here. */
  readonly featureHost?: MaybeRefOrGetterOptional<FeatureHostState<TRow>>;
  /** Evaluator for the frontend tier. Defaults to the basic one. */
  readonly createEngine?: FrontendEngineFactory<TRow>;
}

/**
 * What {@link useTableData} gives the table.
 *
 * @public
 */
export interface UseTableDataResult<TRow> {
  /** The source the table reads, whichever tier serves it. */
  readonly source: ComputedRef<TableSource<TRow>>;
  /** The merged filter runtime every tier shares. */
  readonly runtime: ComputedRef<FilterRuntime<TRow>>;
}

/**
 * Resolve a table's data tier and its declarative-filter runtime.
 *
 * The frontend tier exists for the scope's lifetime; while a source serves the
 * table it is handed no rows and no URL, and keeps its private state.
 *
 * @param input - See {@link UseTableDataOptions}, as a value, ref or getter.
 * @returns The source and the filter runtime.
 *
 * @public
 */
export function useTableData<TRow>(
  input: MaybeRefOrGetter<UseTableDataOptions<TRow>>
): UseTableDataResult<TRow> {
  const options = computed(() => toValue(input));
  const controller = createTableData<TRow>();
  onScopeDispose(controller.dispose);
  // A filter's own option list landing moves the plan through here.
  const revision = useExternalStore({
    getSnapshot: controller.revision,
    subscribe: controller.subscribe,
  });
  const locale = computed(() => toValue(options.value.locale));
  const columns = computed(
    () => flattenColumns(toValue(options.value.columns)).leaves
  );
  const data = useHostRows(() => toValue(options.value.data));
  const planInput = computed(() => {
    const current = options.value;
    return {
      engine: current.engine ?? FILTER_ENGINE_IMPL,
      source: toValue(current.source),
      data: data.value,
      onViewChange: current.onViewChange,
      columns: columns.value,
      declaredFilters: current.filters,
      filterTypes: current.filterTypes,
      featureHost: toValue(current.featureHost),
      locale: locale.value,
      filterFn: current.filterFn,
    };
  });
  // Plans again when an input moves or the controller's own state does.
  const plan = shallowRef(controller.plan(planInput.value));
  watch(
    [planInput, revision],
    ([input]) => {
      plan.value = controller.plan(input);
    },
    { flush: "sync" }
  );
  // The frontend tier owns the URL while it serves the table.
  const onFrontend = computed(() => plan.value.tier === "frontend");
  const frontend = useFrontendData<TRow>(() => {
    const current = options.value;
    const serving = onFrontend.value;
    return {
      urlAdapter: current.urlAdapter,
      urlKey: current.urlKey,
      defaults: current.defaults,
      urlSync: serving ? toValue(current.urlSync) : false,
      arrayExtraKeys: plan.value.runtime.arrayExtraKeys,
      numberExtraKeys: plan.value.runtime.numberExtraKeys,
      data: serving ? tierRows(true, data.value) : INACTIVE_TIER_ROWS,
      columns: serving ? columns.value : INACTIVE_TIER_ROWS,
      getRowId: current.getRowId,
      getSearchText: current.getSearchText,
      getSortValue: current.getSortValue,
      // Read the shared plan only while this tier is active.
      filterFn: serving ? plan.value.filterFn : undefined,
      filterTreeFn: serving ? plan.value.filterTreeFn : undefined,
      filterKey: plan.value.filterKey,
      locale: locale.value,
      paginationMode: current.paginationMode,
      forceMobile: current.forceMobile,
      mobileBreakpoint: current.mobileBreakpoint,
      createEngine: current.createEngine,
      isLoading: serving ? toValue(current.loading) : undefined,
      error: current.error,
    };
  });
  const source = computed(() =>
    controller.finish({
      resolved: toValue(options.value.source) ?? frontend.value,
      frontend: frontend.value,
    })
  );
  useRequestedPaginationMode(
    () => toValue(options.value.source),
    () => toValue(options.value.paginationMode),
    () => frontend.value.paginationMode
  );
  // Once the frame is on screen, tell a frontend table's `onViewChange`.
  watch(source, () => controller.commit(), { flush: "post", immediate: true });
  // Each filter's own option list loads once; one that settles after the
  // filters change reports nothing.
  watch(
    () => plan.value.runtime.defs,
    (_defs, _previous, onCleanup) => {
      onCleanup(controller.loadOptions());
    },
    { immediate: true }
  );
  return { source, runtime: computed(() => plan.value.runtime) };
}
