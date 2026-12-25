import { type StaticTableFeature } from "@adapttable/vue";
import { extendFeature, headerFilterDraw } from "@adapttable/vue/adapter";
import {
  headerFilters as bindingHeaderFilters,
  type HeaderFiltersOptions,
} from "@adapttable/vue/features";

import AntdHeaderFilter from "./filters/AntdHeaderFilter.vue";

/** Element anchored column filters share the binding's lifecycle and field models. */
export function headerFilters(
  options?: HeaderFiltersOptions
): StaticTableFeature {
  return extendFeature(bindingHeaderFilters(options), [
    headerFilterDraw(AntdHeaderFilter),
  ]);
}
export { default as FilterHeaderControl } from "./filters/AntdFilterHeaderControl.vue";
export { default as FilterHeaderRow } from "./filters/AntdFilterHeaderRow.vue";
export { AntdHeaderFilter };
export type {
  FilterHeaderControlOptions,
  FilterHeaderControlProps,
  FilterHeaderRowProps,
} from "@adapttable/vue/adapter";
export type { HeaderFiltersOptions } from "@adapttable/vue/features";
