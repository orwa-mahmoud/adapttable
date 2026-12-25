import type { StaticTableFeature } from "@adapttable/vue";
import { extendFeature, headerFilterDraw } from "@adapttable/vue/adapter";
import {
  headerFilters as bindingHeaderFilters,
  type HeaderFiltersOptions,
} from "@adapttable/vue/features";

import HeaderFilter from "./filters/HeaderFilter.vue";

export function headerFilters(
  options?: HeaderFiltersOptions
): StaticTableFeature {
  return extendFeature(bindingHeaderFilters(options), [
    headerFilterDraw(HeaderFilter),
  ]);
}
export { default as FilterHeaderControl } from "./filters/FilterHeaderControl.vue";
export { default as FilterHeaderRow } from "./filters/FilterHeaderRow.vue";
export { default as HeaderFilter } from "./filters/HeaderFilter.vue";
export type {
  FilterHeaderControlOptions,
  FilterHeaderControlProps,
  FilterHeaderRowProps,
} from "@adapttable/vue/adapter";
export type { HeaderFiltersOptions } from "@adapttable/vue/features";
