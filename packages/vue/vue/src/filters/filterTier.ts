/**
 * The filter half of a table's data: the runtime its declared filters build,
 * the predicates the table's own rows are filtered with, and the counts a
 * checklist shows beside its values.
 *
 * `filters()` and `headerFilters()` carry {@link useFilterTier} in their
 * patch. A table that composes neither never reaches it: its rows go through
 * the host's own `filterFn` and `filterTreeFn` as they are.
 */
import type {
  ExtraFilters,
  FilterRuntime,
  QueryFilterGroup,
  TableSource,
} from "@adapttable/core";
import {
  boundFilter,
  type FeatureHostState,
  joinFilters,
  treeFilter,
} from "@adapttable/core/binding";
import { computed, type ComputedRef, type ShallowRef, toValue } from "vue";

import { flattenColumns } from "../columnDef";
import type { ResolvedTableOptions } from "../shell/shellContract";
import type { UseFrontendDataOptions } from "../source/useFrontendData";
import { createFilterOptionCache } from "./filterOptionCache";

/** What a table hands the filter half of its data. */
export interface FilterTierInput<TRow> {
  /** The resolved table options. */
  readonly resolved: ComputedRef<ResolvedTableOptions<TRow>>;
  /** The table's feature host. */
  readonly registered: ShallowRef<FeatureHostState<TRow>>;
  /** A source the host supplied, if any. */
  readonly supplied: ComputedRef<TableSource<TRow> | undefined>;
  /** The table's own rows, before any filter. */
  readonly data: () => readonly TRow[] | undefined;
  /** The active tier's source, read once the tiers exist. */
  readonly source: () => TableSource<TRow>;
}

/** The options of the table's own rows that filters change. */
type FilteredOptions<TRow> = Pick<
  UseFrontendDataOptions<TRow>,
  | "filterFn"
  | "filterTreeFn"
  | "filterKey"
  | "arrayExtraKeys"
  | "numberExtraKeys"
>;

/** The filter half of one table's data. */
export interface FilterTier<TRow> {
  /** The declared filters, while a filter engine is composed. */
  readonly runtime: ComputedRef<FilterRuntime<TRow> | undefined>;
  /** What the table's own rows are filtered with, over the host's options. */
  readonly options: ComputedRef<FilteredOptions<TRow> | undefined>;
  /** The active tier's source, with its counts. */
  readonly source: ComputedRef<TableSource<TRow>>;
}

/**
 * Create the filter half of one table's data.
 *
 * @param input - See `FilterTierInput`.
 * @returns See `FilterTier`.
 */
export function useFilterTier<TRow>({
  resolved,
  registered,
  supplied,
  data,
  source,
}: FilterTierInput<TRow>): FilterTier<TRow> {
  const optionCache = createFilterOptionCache<TRow>();
  const runtime = computed(() => {
    const engine = resolved.value.filterEngine;
    if (!engine) {
      optionCache.clear();
      return undefined;
    }
    const columns = flattenColumns(toValue(resolved.value.columns)).leaves;
    const definitions = resolved.value.filters ?? [];
    return engine.buildRuntime({
      columns,
      declaredFilters: definitions,
      locale: toValue(resolved.value.locale),
      data: supplied.value?.allFilteredRows ?? data() ?? [],
      loadedOptions: {},
      filterTypes: resolved.value.filterTypes,
      featureHost: registered.value,
      optionCache: optionCache.reconcile(columns, definitions),
    });
  });
  const filterRows = joinFilters<TRow, ExtraFilters>(() => [
    runtime.value?.filterFn,
    resolved.value.filterFn,
  ]);
  const filterTree = joinFilters<TRow, QueryFilterGroup>(() => {
    const { filterEngine, filterTreeFn } = resolved.value;
    const filters = runtime.value;
    return [
      filters && filterEngine && treeFilter(filterEngine, filters),
      filterTreeFn,
    ];
  });
  const options = computed(() => {
    const filters = runtime.value;
    if (!filters) return undefined;
    const { filterKey, arrayExtraKeys, numberExtraKeys } = resolved.value;
    return {
      filterFn: filterRows,
      filterTreeFn: filterTree,
      filterKey: `${String(filters.filterKey)}:${String(toValue(filterKey) ?? "")}`,
      arrayExtraKeys: [
        ...(toValue(arrayExtraKeys) ?? []),
        ...(filters.arrayExtraKeys ?? []),
      ],
      numberExtraKeys: [
        ...(toValue(numberExtraKeys) ?? []),
        ...(filters.numberExtraKeys ?? []),
      ],
    };
  });
  // What the counts read, each on its own, so a page turn or a sort leaves
  // them alone.
  const searchedRows = computed(() => source().allSearchedRows);
  const extraFilters = computed(() => source().extra);
  const activeTree = computed(() => source().filterTree);
  const facets = computed(() => {
    const filters = runtime.value;
    const engine = resolved.value.filterEngine;
    const rows = searchedRows.value;
    if (!filters || !engine || supplied.value || !rows) return undefined;
    // A checklist counts the rows its own choice would leave: every other
    // filter applies, the filter tree included.
    const tree = boundFilter<TRow, QueryFilterGroup, ExtraFilters>(
      filterTree,
      activeTree.value
    );
    const keep = joinFilters(() => [filterRows, tree]);
    return engine.computeFacets(
      filters.defs,
      rows,
      extraFilters.value,
      keep,
      filters.registry
    );
  });
  return {
    runtime,
    options,
    source: computed(() =>
      facets.value ? { ...source(), facets: facets.value } : source()
    ),
  };
}
