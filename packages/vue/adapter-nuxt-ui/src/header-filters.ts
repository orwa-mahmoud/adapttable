import type { StaticTableFeature } from "@adapttable/vue";
import { extendFeature, headerFilterDraw } from "@adapttable/vue/adapter";
import {
  headerFilters as bindingHeaderFilters,
  type HeaderFiltersOptions,
} from "@adapttable/vue/features";

import NuxtHeaderFilter from "./filters/NuxtHeaderFilter.vue";
/** Column popovers use the same binding-owned filter fields as the toolbar. */
export function headerFilters(
  options?: HeaderFiltersOptions
): StaticTableFeature {
  return extendFeature(bindingHeaderFilters(options), [
    headerFilterDraw(NuxtHeaderFilter),
  ]);
}
export { default as FilterHeaderControl } from "./filters/NuxtFilterHeaderControl.vue";
export { default as FilterHeaderRow } from "./filters/NuxtFilterHeaderRow.vue";
export { default as NuxtHeaderFilter } from "./filters/NuxtHeaderFilter.vue";
export type {
  FilterHeaderControlOptions,
  FilterHeaderControlProps,
  FilterHeaderRowProps,
} from "@adapttable/vue/adapter";
export type { HeaderFiltersOptions } from "@adapttable/vue/features";
