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

import { ElementFilterChips } from "./filters/ElementFilterChips";
import { ElementFiltersPanel } from "./filters/ElementFiltersPanel";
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
      slotRender(FILTERS_PANEL, () => h(ElementFiltersPanel, { widgets })),
      slotRender(ACTIVE_FILTER_CHIPS, (props) =>
        h(ElementFilterChips, { ...props })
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

export { ElementChecklistFilter as ChecklistFilter } from "./filters/ElementChecklistFilter";
export { default as FilterField } from "./filters/ElementFilterField.vue";
export { ElementFilterTree as FilterTreeBuilder } from "./filters/ElementFilterTree";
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
  FilterFieldOptions,
  FilterTreeBuilderProps,
} from "@adapttable/vue/adapter";
export type { FiltersOptions } from "@adapttable/vue/features";
export { filterTypes } from "@adapttable/vue/features";
