import { type StaticTableFeature } from "@adapttable/vue";
import { extendFeature, headerFilterDraw } from "@adapttable/vue/adapter";
import {
  headerFilters as bindingHeaderFilters,
  type HeaderFiltersOptions,
} from "@adapttable/vue/features";

import ElementHeaderFilter from "./filters/ElementHeaderFilter.vue";

/** Element anchored column filters share the binding's lifecycle and field models. */
export function headerFilters(
  options?: HeaderFiltersOptions
): StaticTableFeature {
  return extendFeature(bindingHeaderFilters(options), [
    headerFilterDraw(ElementHeaderFilter),
  ]);
}
export { default as FilterHeaderControl } from "./filters/ElementFilterHeaderControl.vue";
export { default as FilterHeaderRow } from "./filters/ElementFilterHeaderRow.vue";
export { ElementHeaderFilter };
export type {
  FilterHeaderControlOptions,
  FilterHeaderControlProps,
  FilterHeaderRowProps,
} from "@adapttable/vue/adapter";
export type { HeaderFiltersOptions } from "@adapttable/vue/features";
