import { type StaticTableFeature } from "@adapttable/vue";
import { extendFeature, headerFilterDraw } from "@adapttable/vue/adapter";
import {
  headerFilters as bindingHeaderFilters,
  type HeaderFiltersOptions,
} from "@adapttable/vue/features";

import { NativeHeaderFilter } from "./filters/NativeHeaderFilter";

/** Native anchored column filters share the binding's lifecycle and field models. */
export function headerFilters(
  options?: HeaderFiltersOptions
): StaticTableFeature {
  return extendFeature(bindingHeaderFilters(options), [
    headerFilterDraw(NativeHeaderFilter),
  ]);
}
export { default as FilterHeaderControl } from "./filters/NativeFilterHeaderControl.vue";
export { default as FilterHeaderRow } from "./filters/NativeFilterHeaderRow.vue";
export { NativeHeaderFilter } from "./filters/NativeHeaderFilter";
export type {
  FilterHeaderControlOptions,
  FilterHeaderControlProps,
  FilterHeaderRowProps,
} from "@adapttable/vue/adapter";
export type { HeaderFiltersOptions } from "@adapttable/vue/features";
