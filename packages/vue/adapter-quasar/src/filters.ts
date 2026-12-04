import type { FilterDef, TableFeature } from "@adapttable/vue";
import {
  ACTIVE_FILTER_CHIPS,
  type AdapterFiltersFeature,
  extendFeature,
  FILTERS_PANEL,
  type FilterWidget,
  slotRender,
} from "@adapttable/vue/adapter";
import {
  filters as bindingFilters,
  type FiltersOptions,
} from "@adapttable/vue/features";
import { h } from "vue";

import { QuasarFilterChips } from "./filters/QuasarFilterChips";
import { QuasarFiltersPanel } from "./filters/QuasarFiltersPanel";
import { FILTER_WIDGETS } from "./filters/widgets";
function filtersDrawing(
  widgets: readonly FilterWidget[],
  narrow: boolean
): AdapterFiltersFeature {
  return <TRow>(
    defs: readonly FilterDef<TRow>[] = [],
    options: FiltersOptions = {}
  ): TableFeature<TRow> =>
    extendFeature(bindingFilters(defs, options, narrow ? widgets : undefined), [
      slotRender(FILTERS_PANEL, () => h(QuasarFiltersPanel, { widgets })),
      slotRender(ACTIVE_FILTER_CHIPS, (props) =>
        h(QuasarFilterChips, { ...props })
      ),
    ]);
}

/**
 * Declarative filters whose fields are drawn with only the given widgets, so
 * the widgets a table never shows stay out of its bundle. A filter whose
 * widget is missing throws when its field draws.
 *
 * @param widgets - The widgets to draw fields with, such as `textFilterWidget`.
 *
 * @public
 */
export function filtersWith(
  widgets: readonly FilterWidget[]
): AdapterFiltersFeature {
  return filtersDrawing(widgets, true);
}

/** Declarative filters with every widget, on the complete filter engine.
 *
 * @public
 */
export const filters = /* @__PURE__ */ filtersDrawing(FILTER_WIDGETS, false);

export { default as ChecklistFilter } from "./filters/QuasarChecklistFilter.vue";
export { default as QuasarFilterField } from "./filters/QuasarFilterField.vue";
export { default as FilterTreeBuilder } from "./filters/QuasarFilterTree.vue";
export {
  booleanFilterWidget,
  checklistFilterWidget,
  multiSelectFilterWidget,
  rangeFilterWidget,
  selectFilterWidget,
  textFilterWidget,
} from "./filters/widgets";
export type { FilterDef, FilterOption, FilterTypeSpec } from "@adapttable/vue";
export type {
  AdapterFiltersFeature,
  FilterWidget,
} from "@adapttable/vue/adapter";
export type {
  ChecklistFilterProps,
  FilterTreeBuilderProps,
} from "@adapttable/vue/adapter";
export type { FiltersOptions } from "@adapttable/vue/features";
export { filterTypes } from "@adapttable/vue/features";
