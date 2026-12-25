import {
  type AdapterFiltersFeature,
  createAdapterFiltersDeclared,
  createAdapterFiltersWith,
  type FilterOverlaySlotProps,
  type FilterTypeSpec,
  type FilterWidget,
  type RowTypedFactory,
} from "@adapttable/react/adapter";
export { filterTypes } from "@adapttable/react/features";

import { Chips } from "./components/ActiveFilterChips";
import { FILTER_WIDGETS, FilterFields } from "./components/AutoFilterForm";
import { FilterDrawer } from "./components/FilterDrawer";
import { FilterPopover } from "./components/FilterPopover";
import { FilterTreeBuilder } from "./components/FilterTreeBuilder";
import type { BaseUiAccentColor } from "./types";

export {
  booleanFilterWidget,
  checklistFilterWidget,
  multiSelectFilterWidget,
  rangeFilterWidget,
  selectFilterWidget,
  textFilterWidget,
} from "./components/AutoFilterForm";
export type { FilterWidget } from "@adapttable/react/adapter";

function DrawerSlot(props: Readonly<FilterOverlaySlotProps>) {
  const accentColor = props.accentColor as BaseUiAccentColor | undefined;
  return <FilterDrawer {...props} accentColor={accentColor} />;
}

function PopoverSlot({ children, ...props }: Readonly<FilterOverlaySlotProps>) {
  const accentColor = props.accentColor as BaseUiAccentColor | undefined;
  return (
    <FilterPopover {...props} accentColor={accentColor}>
      {children}
    </FilterPopover>
  );
}

const PARTS = {
  Tree: FilterTreeBuilder,
  Fields: FilterFields,
  ActiveFilterChips: Chips,
  FilterDrawer: DrawerSlot,
  FilterPopover: PopoverSlot,
};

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
  return createAdapterFiltersWith(PARTS, widgets);
}

/**
 * Declarative filters on an engine built only from `specs`. `filters` and
 * `filtersWith` keep the engine they already use. A spec with no `render`
 * whose widget kind none of `widgets` draw throws here. A filter whose type
 * is missing from `specs` warns, matches every row, draws no field and shows
 * no chip. Specs carried on a widget are not added.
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
  return createAdapterFiltersDeclared(PARTS, widgets, specs);
}

/** Declarative filters with this kit's chip strip, panel and every widget. @public */
export const filters = /* @__PURE__ */ filtersWith(FILTER_WIDGETS);
