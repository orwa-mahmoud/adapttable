/**
 * The filtering family — `@adapttable/bootstrap-vue-next/filtering`.
 *
 * Its own entry, so a table that imports `filters` or `headerFilters` alone
 * loads that member alone.
 */
import type {
  FilterDef,
  NoCall,
  RowTypedFeatureList,
  TableFeature,
} from "@adapttable/vue";
import { filteringFamilyList } from "@adapttable/vue/adapter";

import { filters } from "./filters";
import { headerFilters } from "./header-filters";

/** The row is the table's own when the feature is written inside it. @public */
export function filteringFamily<TRow>(
  ...form: NoCall
): RowTypedFeatureList<TRow>;
/**
 * All of filtering — the filter panel for the given definitions and the
 * header controls — with this kit's controls, passed to `features` as one
 * entry.
 *
 * @public
 */
export function filteringFamily<TRow>(
  defs: readonly FilterDef<TRow>[]
): readonly TableFeature<TRow>[];
export function filteringFamily<TRow>(
  defs: readonly FilterDef<TRow>[]
): readonly TableFeature<TRow>[] {
  return filteringFamilyList<TableFeature<TRow>, FilterDef<TRow>>(
    { filters: (given) => filters(given), headerFilters },
    defs
  );
}
