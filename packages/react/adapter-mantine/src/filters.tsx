import {
  type AdapterFiltersFeature,
  createAdapterFiltersFeature,
  createAdapterFiltersFeatureOn,
  filterEngineForDeclared,
  type FilterOverlaySlotProps,
  type FiltersFormSlotProps,
  type FilterTypeSpec,
  type FilterWidget,
  type RowTypedFactory,
} from "@adapttable/react/adapter";
export { filterTypes } from "@adapttable/react/features";

import { ActiveFilterChips } from "./components/ActiveFilterChips";
import { FILTER_WIDGETS, FilterFields } from "./components/AutoFilterForm";
import { FilterDrawer } from "./components/FilterDrawer";
import { FilterPopover } from "./components/FilterPopover";
import { FilterTreeBuilder } from "./components/FilterTreeBuilder";

/** The filters panel body, drawing its simple fields with `widgets`. */
function filtersFormWith(widgets: readonly FilterWidget[]) {
  return function FiltersForm(props: Readonly<FiltersFormSlotProps<unknown>>) {
    return (
      <div
        data-adapttable-part="filters-form"
        style={{ display: "flex", flexDirection: "column", gap: 16 }}
      >
        <FilterTreeBuilder
          defs={props.defs}
          source={props.source}
          labels={props.labels}
          registry={props.registry}
          defaultExpanded={props.defaultExpanded}
        />
        {props.showSimpleFields ? (
          <FilterFields
            defs={props.defs}
            source={props.source}
            labels={props.labels}
            registry={props.registry}
            widgets={widgets}
          />
        ) : null}
      </div>
    );
  };
}

function ChipsSlot({
  chips,
  onClearAll,
  labels,
}: Readonly<{
  chips: Parameters<typeof ActiveFilterChips>[0]["chips"];
  onClearAll?: () => void;
  labels: {
    filters: string;
    clearAll: string;
    removeFilter: (label: string) => string;
  };
}>) {
  return (
    <ActiveFilterChips
      chips={chips}
      onClearAll={onClearAll}
      label={labels.filters}
      clearAllLabel={labels.clearAll}
      removeLabel={labels.removeFilter}
    />
  );
}

function DrawerSlot(props: Readonly<FilterOverlaySlotProps>) {
  return (
    <FilterDrawer
      opened={props.open}
      onClose={props.onClose}
      filters={props.filters}
      activeFilterCount={props.activeFilterCount}
      onClearFilters={props.onClearFilters}
      labels={props.labels}
      dir={props.dir}
    />
  );
}

function PopoverSlot(props: Readonly<FilterOverlaySlotProps>) {
  return (
    <FilterPopover
      open={props.open}
      onClose={props.onClose}
      filters={props.filters}
      activeFilterCount={props.activeFilterCount}
      onClearFilters={props.onClearFilters}
      labels={props.labels}
      dir={props.dir}
    >
      {props.children}
    </FilterPopover>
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
  return createAdapterFiltersFeature({
    FiltersForm: filtersFormWith(widgets),
    ActiveFilterChips: ChipsSlot,
    FilterDrawer: DrawerSlot,
    FilterPopover: PopoverSlot,
  });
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
  return createAdapterFiltersFeatureOn(
    {
      FiltersForm: filtersFormWith(widgets),
      ActiveFilterChips: ChipsSlot,
      FilterDrawer: DrawerSlot,
      FilterPopover: PopoverSlot,
    },
    filterEngineForDeclared(widgets, specs)
  );
}

/** Declarative filters with this kit's chip strip, panel and every widget. @public */
export const filters = /* @__PURE__ */ filtersWith(FILTER_WIDGETS);

export {
  booleanFilterWidget,
  checklistFilterWidget,
  multiSelectFilterWidget,
  rangeFilterWidget,
  selectFilterWidget,
  textFilterWidget,
} from "./components/AutoFilterForm";
export type { FilterWidget } from "@adapttable/react/adapter";
