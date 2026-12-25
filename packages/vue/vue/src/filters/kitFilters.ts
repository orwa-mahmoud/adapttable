/** The filters entries every kit composes, drawn with the kit's own controls. */
import type { FilterDef, FilterTypeSpec } from "@adapttable/core";
import {
  ACTIVE_FILTER_CHIPS,
  filterEngineForDeclared,
  slotRender,
} from "@adapttable/core/binding";
import { type Component, h } from "vue";

import {
  extendFeature,
  type RowTypedFactory,
  type TableFeature,
} from "../features/tableFeature";
import { FILTERS_PANEL } from "../features/toolbarEntries";
import { filters, filtersOn, type FiltersOptions } from "../filters";
import type { AdapterFiltersFeature, FilterWidget } from "./filterWidgets";

/** What a kit draws its filters with. @public */
export interface KitFilterParts {
  /** The Filters button and its panel, given the `widgets` of its fields. */
  readonly Panel: Component;
  /** The chips of the filters in force, given `ActiveFilterChipsSlotProps`. */
  readonly Chips: Component;
}

/* @__NO_SIDE_EFFECTS__ */
function drawnWith(
  { Panel, Chips }: KitFilterParts,
  widgets: readonly FilterWidget[],
  feature: AdapterFiltersFeature
): RowTypedFactory<AdapterFiltersFeature> {
  const drawn: AdapterFiltersFeature = <TRow>(
    defs: readonly FilterDef<TRow>[] = [],
    options: FiltersOptions = {}
  ): TableFeature<TRow> =>
    extendFeature(feature(defs, options), [
      slotRender(FILTERS_PANEL, () => h(Panel, { widgets })),
      slotRender(ACTIVE_FILTER_CHIPS, (props) => h(Chips, { ...props })),
    ]);
  return drawn as RowTypedFactory<AdapterFiltersFeature>;
}

/**
 * Build a kit's `filters()`, or its `filtersWith(widgets)`, on the complete
 * filter engine.
 *
 * @param parts - The kit's filter panel and chips.
 * @param widgets - The widgets the panel draws its fields with.
 * @returns The feature factory a table composes.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createKitFilters(
  parts: KitFilterParts,
  widgets: readonly FilterWidget[]
): RowTypedFactory<AdapterFiltersFeature> {
  return drawnWith(parts, widgets, filters);
}

/**
 * Build a kit's `filtersDeclared(widgets, specs)`: its filters on an engine
 * that knows only `specs`, so the complete registry stays out of the bundle.
 *
 * @param parts - The kit's filter panel and chips.
 * @param widgets - The widgets the panel draws its fields with.
 * @param specs - The filter types the table declares.
 * @returns The feature factory a table composes.
 *
 * @throws When a spec without a `render` has no widget among `widgets`.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createKitDeclaredFilters(
  parts: KitFilterParts,
  widgets: readonly FilterWidget[],
  specs: readonly FilterTypeSpec[]
): RowTypedFactory<AdapterFiltersFeature> {
  return drawnWith(
    parts,
    widgets,
    filtersOn(filterEngineForDeclared(widgets, specs))
  );
}
