import type { FilterTypeSpec } from "@adapttable/vue";
import {
  type ActiveFilterChipsSlotProps,
  type AdapterFiltersFeature,
  createKitDeclaredFilters,
  createKitFilters,
  filterViewKey,
  type FilterWidget,
  type KitFilterParts,
  type RowTypedFactory,
  useDataTableClassNames,
  useFeatureState,
} from "@adapttable/vue/adapter";
import type { filters as bindingFilters } from "@adapttable/vue/features";
import { defineComponent, h, type PropType } from "vue";

import { FilterChips } from "./FilterChips";
import { WidgetFilterPanel } from "./FilterPanel";

function useShadcnFilterPanel(props: {
  readonly widgets: readonly FilterWidget[];
}) {
  const widgets = props.widgets;
  const model = useFeatureState(filterViewKey());
  const names = useDataTableClassNames();
  return () =>
    model.value
      ? h(WidgetFilterPanel, {
          model: model.value,
          classNames: names.value,
          widgets,
        })
      : null;
}

const PanelFeatureControl = defineComponent({
  name: "ShadcnFilterPanelFeature",
  props: {
    /** The widgets the panel draws its fields with. */
    widgets: {
      type: Array as PropType<readonly FilterWidget[]>,
      required: true,
    },
  },
  setup: useShadcnFilterPanel,
});
const ChipsFeatureControl = defineComponent(
  (props: ActiveFilterChipsSlotProps) => {
    const names = useDataTableClassNames();
    return () => h(FilterChips, { ...props, classNames: names.value });
  },
  {
    name: "ShadcnFilterChipsFeature",
    props: ["chips", "labels", "onClearAll"],
  }
);

export type FiltersOptions = NonNullable<Parameters<typeof bindingFilters>[1]>;

const PARTS: KitFilterParts = {
  Panel: PanelFeatureControl,
  Chips: ChipsFeatureControl,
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
