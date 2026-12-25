import type { StaticTableFeature } from "@adapttable/vue";
import { extendFeature, headerFilterDraw } from "@adapttable/vue/adapter";
import {
  headerFilters as bindingHeaderFilters,
  type HeaderFiltersOptions,
} from "@adapttable/vue/features";

import VuetifyHeaderFilter from "./filters/VuetifyHeaderFilter.vue";

export function headerFilters(
  options?: HeaderFiltersOptions
): StaticTableFeature {
  return extendFeature(bindingHeaderFilters(options), [
    headerFilterDraw(VuetifyHeaderFilter),
  ]);
}
export { default as FilterHeaderControl } from "./filters/VuetifyFilterHeaderControl.vue";
export { default as FilterHeaderRow } from "./filters/VuetifyFilterHeaderRow.vue";
export { default as VuetifyHeaderFilter } from "./filters/VuetifyHeaderFilter.vue";
export type {
  FilterHeaderControlOptions,
  FilterHeaderControlProps,
  FilterHeaderRowProps,
} from "@adapttable/vue/adapter";
export type { HeaderFiltersOptions } from "@adapttable/vue/features";
