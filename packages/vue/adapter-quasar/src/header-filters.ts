import type { StaticTableFeature } from "@adapttable/vue";
import { extendFeature, headerFilterDraw } from "@adapttable/vue/adapter";
import {
  headerFilters as bindingHeaderFilters,
  type HeaderFiltersOptions,
} from "@adapttable/vue/features";

import QuasarHeaderFilter from "./filters/QuasarHeaderFilter.vue";
/** Column popovers use the same binding-owned filter fields as the toolbar. */
export function headerFilters(
  options?: HeaderFiltersOptions
): StaticTableFeature {
  return extendFeature(bindingHeaderFilters(options), [
    headerFilterDraw(QuasarHeaderFilter),
  ]);
}
export { default as FilterHeaderControl } from "./filters/QuasarFilterHeaderControl.vue";
export { default as FilterHeaderRow } from "./filters/QuasarFilterHeaderRow.vue";
export { default as QuasarHeaderFilter } from "./filters/QuasarHeaderFilter.vue";
export type {
  FilterHeaderControlOptions,
  FilterHeaderControlProps,
  FilterHeaderRowProps,
} from "@adapttable/vue/adapter";
export type { HeaderFiltersOptions } from "@adapttable/vue/features";
