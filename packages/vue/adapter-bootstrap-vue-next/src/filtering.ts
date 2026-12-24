import { type FilterDef } from "@adapttable/vue";
/**
 * The filtering family — `@adapttable/bootstrap-vue-next/filtering`.
 *
 * Its own entry, so a table that imports `filters` or `headerFilters` alone
 * loads that member alone.
 */
import {
  type FilteringFamilyFactory,
  kitFilteringFamily,
  type RowTypedListFactory,
} from "@adapttable/vue/adapter";

import { filters } from "./filters";
import { headerFilters } from "./header-filters";

/**
 * All of filtering — the filter panel for the given definitions and the
 * header controls — with this kit's controls, passed to `features` as one
 * entry.
 *
 * @public
 */
export const filteringFamily = (<TRow>(defs: readonly FilterDef<TRow>[]) =>
  kitFilteringFamily<TRow>(
    { filters: (given) => filters(given), headerFilters },
    defs
  )) satisfies FilteringFamilyFactory as RowTypedListFactory<FilteringFamilyFactory>;
