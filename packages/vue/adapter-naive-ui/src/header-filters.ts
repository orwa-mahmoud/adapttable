import type { StaticTableFeature } from "@adapttable/vue";
import { extendFeature, headerFilterDraw } from "@adapttable/vue/adapter";
import {
  headerFilters as bindingHeaderFilters,
  type HeaderFiltersOptions,
} from "@adapttable/vue/features";

import NaiveHeaderFilter from "./filters/NaiveHeaderFilter.vue";

export function headerFilters(
  options?: HeaderFiltersOptions
): StaticTableFeature {
  return extendFeature(bindingHeaderFilters(options), [
    headerFilterDraw(NaiveHeaderFilter),
  ]);
}

export { default as FilterHeaderControl } from "./filters/NaiveFilterHeaderControl.vue";
export { default as FilterHeaderRow } from "./filters/NaiveFilterHeaderRow.vue";
export { default as NaiveHeaderFilter } from "./filters/NaiveHeaderFilter.vue";
export type {
  FilterHeaderControlOptions,
  FilterHeaderControlProps,
  FilterHeaderRowProps,
} from "@adapttable/vue/adapter";
export type { HeaderFiltersOptions } from "@adapttable/vue/features";
