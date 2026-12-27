import type { StaticTableFeature } from "@adapttable/vue";
import {
  extendFeature,
  headerFilterSlotKey,
  slotRender,
} from "@adapttable/vue/adapter";
import {
  headerFilters as bindingHeaderFilters,
  type HeaderFiltersOptions,
} from "@adapttable/vue/features";
import { h } from "vue";

import NaiveHeaderFilter from "./filters/NaiveHeaderFilter.vue";

export function headerFilters(
  options?: HeaderFiltersOptions
): StaticTableFeature {
  return extendFeature(bindingHeaderFilters(options), [
    slotRender(headerFilterSlotKey<unknown>(), (props) =>
      h(NaiveHeaderFilter, { ...props })
    ),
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
