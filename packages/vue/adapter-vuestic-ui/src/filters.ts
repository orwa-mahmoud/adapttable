import type { FilterDef, FilterTypeSpec, TableFeature } from "@adapttable/vue";
import {
  ACTIVE_FILTER_CHIPS,
  type AdapterFiltersFeature,
  extendFeature,
  filterEngineForDeclared,
  FILTERS_PANEL,
  filtersOn,
  type FilterWidget,
  type RowTypedFactory,
  slotRender,
} from "@adapttable/vue/adapter";
import {
  filters as bindingFilters,
  type FiltersOptions,
} from "@adapttable/vue/features";
import { h } from "vue";

import { VuesticFilterChips } from "./filters/VuesticFilterChips";
import { VuesticFiltersPanel } from "./filters/VuesticFiltersPanel";
import { FILTER_WIDGETS } from "./filters/widgets";

function drawFilters(
  widgets: readonly FilterWidget[],
  feature: AdapterFiltersFeature
): RowTypedFactory<AdapterFiltersFeature> {
  const filters: AdapterFiltersFeature = <TRow>(
    defs: readonly FilterDef<TRow>[] = [],
    options: FiltersOptions = {}
  ): TableFeature<TRow> =>
    extendFeature(feature(defs, options), [
      slotRender(FILTERS_PANEL, () => h(VuesticFiltersPanel, { widgets })),
      slotRender(ACTIVE_FILTER_CHIPS, (props) =>
        h(VuesticFilterChips, { ...props })
      ),
    ]);
  return filters as RowTypedFactory<AdapterFiltersFeature>;
}

function filtersDrawing(
  widgets: readonly FilterWidget[]
): RowTypedFactory<AdapterFiltersFeature> {
  return drawFilters(widgets, bindingFilters);
}

/**
 * Declarative filters on an engine built only from `specs`. `filters` and
 * `filtersWith` keep the complete registry. A spec with no `render` whose
 * widget kind none of `widgets` draw throws here. A filter whose type is
 * missing from `specs` warns, matches every row, draws no field and shows
 * no chip.
 *
 * @param widgets - The widgets to draw fields with, such as `textFilterWidget`.
 * @param specs - The types this table declares, such as `textFilterSpecs()`.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function filtersDeclared(
  widgets: readonly FilterWidget[],
  specs: readonly FilterTypeSpec[]
): RowTypedFactory<AdapterFiltersFeature> {
  return drawFilters(
    widgets,
    filtersOn(filterEngineForDeclared(widgets, specs))
  );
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
): RowTypedFactory<AdapterFiltersFeature> {
  return filtersDrawing(widgets);
}

/** Declarative filters with every widget, on the complete filter engine.
 *
 * @public
 */
export const filters = /* @__PURE__ */ filtersDrawing(FILTER_WIDGETS);

export { VuesticChecklistFilter as ChecklistFilter } from "./filters/VuesticChecklistFilter";
export { default as FilterField } from "./filters/VuesticFilterField.vue";
export { VuesticFilterTree as FilterTreeBuilder } from "./filters/VuesticFilterTree";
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
