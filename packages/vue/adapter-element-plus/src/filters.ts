import type { FilterTypeSpec } from "@adapttable/vue";
import {
  type AdapterFiltersFeature,
  createKitDeclaredFilters,
  createKitFilters,
  type FilterWidget,
  type KitFilterParts,
  type RowTypedFactory,
} from "@adapttable/vue/adapter";

import { ElementFilterChips } from "./filters/ElementFilterChips";
import { ElementFiltersPanel } from "./filters/ElementFiltersPanel";
import { FILTER_WIDGETS } from "./filters/widgets";

const PARTS: KitFilterParts = {
  Panel: ElementFiltersPanel,
  Chips: ElementFilterChips,
};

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
  return createKitDeclaredFilters(PARTS, widgets, specs);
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
  return createKitFilters(PARTS, widgets);
}

/** Declarative filters with every widget, on the complete filter engine.
 *
 * @public
 */
export const filters = /* @__PURE__ */ createKitFilters(PARTS, FILTER_WIDGETS);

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
  ChecklistFilterProps,
  FilterFieldOptions,
  FilterTreeBuilderProps,
  FilterWidget,
} from "@adapttable/vue/adapter";
export type { FiltersOptions } from "@adapttable/vue/features";
export { filterTypes } from "@adapttable/vue/features";
