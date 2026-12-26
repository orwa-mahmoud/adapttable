// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * Declarative filters — `@adapttable/ngx-bootstrap/filters`.
 *
 * @packageDocumentation
 */
import {
  type AdaptTableFeature,
  extendFeature,
  type FilterDef,
  type FilterTypeSpec,
} from "@adapttable/angular";
import {
  ACTIVE_FILTER_CHIPS,
  type AdapterFiltersFeature,
  coreFilters,
  coreFiltersOn,
  FILTER_DRAWER,
  FILTER_POPOVER,
  filterEngineForDeclared,
  type FilterPanelOptions,
  FILTERS_CONTROL,
  FILTERS_FORM,
  type FilterWidget,
  slotRender,
  withFilterWidgets,
} from "@adapttable/angular/adapter";
import {
  AdaptFilterChips,
  AdaptFilterDrawer,
  AdaptFilterPopover,
  AdaptFiltersControl,
  AdaptFiltersForm,
  booleanFilterWidget,
  checklistFilterWidget,
  multiSelectFilterWidget,
  rangeFilterWidget,
  selectFilterWidget,
  textFilterWidget,
} from "@adapttable/ngx-bootstrap";

function drawFilters(
  widgets: readonly FilterWidget[],
  feature: AdapterFiltersFeature
): AdapterFiltersFeature {
  return <TRow>(
    defs: readonly FilterDef<TRow>[] = [],
    options?: FilterPanelOptions
  ): AdaptTableFeature =>
    withFilterWidgets(
      extendFeature(feature(defs, options), [
        slotRender(FILTERS_CONTROL, () => AdaptFiltersControl),
        slotRender(FILTERS_FORM, () => AdaptFiltersForm),
        slotRender(FILTER_POPOVER, () => AdaptFilterPopover),
        slotRender(FILTER_DRAWER, () => AdaptFilterDrawer),
        slotRender(ACTIVE_FILTER_CHIPS, () => AdaptFilterChips),
      ]),
      widgets
    );
}

function filtersDrawing(
  widgets: readonly FilterWidget[]
): AdapterFiltersFeature {
  return drawFilters(widgets, coreFilters);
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
): AdapterFiltersFeature {
  return drawFilters(
    widgets,
    coreFiltersOn(filterEngineForDeclared(widgets, specs))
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
): AdapterFiltersFeature {
  return filtersDrawing(widgets);
}

/** Every widget: what `filters` draws its fields with. */
const everyWidget = /* @__PURE__ */ filtersDrawing([
  textFilterWidget,
  booleanFilterWidget,
  selectFilterWidget,
  multiSelectFilterWidget,
  checklistFilterWidget,
  rangeFilterWidget,
]);

/**
 * Declarative filters: the Filters button with an anchored popover (or the
 * drawer, with `filtersMode="drawer"`), the nested AND/OR builder, one
 * native field per definition, and removable chips for what is active.
 *
 * @param defs - The filter definitions. Columns that declare `filter` add
 *   theirs.
 *
 * @public
 */
export function filters<TRow>(
  defs?: readonly FilterDef<TRow>[],
  options?: FilterPanelOptions
): AdaptTableFeature {
  return everyWidget(defs, options);
}

export {
  booleanFilterWidget,
  checklistFilterWidget,
  multiSelectFilterWidget,
  rangeFilterWidget,
  selectFilterWidget,
  textFilterWidget,
};
export type {
  AdapterFiltersFeature,
  FilterWidget,
} from "@adapttable/angular/adapter";
export { filterTypes } from "@adapttable/angular/features";
