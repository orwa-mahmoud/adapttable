import { type StaticTableFeature } from "@adapttable/vue";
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

import VuesticHeaderFilter from "./filters/VuesticHeaderFilter.vue";

/** Element anchored column filters share the binding's lifecycle and field models. */
export function headerFilters(
  options?: HeaderFiltersOptions
): StaticTableFeature {
  return extendFeature(bindingHeaderFilters(options), [
    slotRender(headerFilterSlotKey<unknown>(), (props) =>
      h(VuesticHeaderFilter, { ...props })
    ),
  ]);
}
export { default as FilterHeaderControl } from "./filters/VuesticFilterHeaderControl.vue";
export { default as FilterHeaderRow } from "./filters/VuesticFilterHeaderRow.vue";
export { VuesticHeaderFilter };
export type {
  FilterHeaderControlOptions,
  FilterHeaderControlProps,
  FilterHeaderRowProps,
} from "@adapttable/vue/adapter";
export type { HeaderFiltersOptions } from "@adapttable/vue/features";
