import {
  filterPanelButtonClass,
  FilterPanelChrome,
  type FilterPanelSlots,
  filterPanelTrigger,
  filterViewKey,
  type FilterWidget,
  filterWidgetComponent,
  useFeatureState,
} from "@adapttable/vue/adapter";
import { defineComponent, h, type PropType } from "vue";

import { useHeadlessClasses } from "../context";
import { headlessButton } from "../controls/basic";
import { HeadlessSurface } from "../controls/HeadlessSurface";
import FilterTreeBuilder from "./FilterTreeBuilder.vue";

function useHeadlessFiltersPanel(props: {
  readonly widgets: readonly FilterWidget[];
}) {
  const widgets = props.widgets;
  const names = useHeadlessClasses();
  const model = useFeatureState(filterViewKey<unknown>());
  const controls: FilterPanelSlots<unknown> = {
    Trigger: (control) =>
      filterPanelTrigger(control, names.value, headlessButton),
    Button: (control) =>
      headlessButton(
        {
          "data-adapttable-part": control.part,
          disabled: control.disabled,
          onClick: control.onClick,
          class: filterPanelButtonClass(control.part, names.value),
        },
        control.label
      ),
    Field: (control) =>
      h(filterWidgetComponent(control.def, control.registry, widgets), control),
    Tree: (control) =>
      h(FilterTreeBuilder, { ...control, classNames: names.value }),
    Popover: (control) => h(HeadlessSurface, { ...control, modal: false }),
    Drawer: (control) =>
      h(HeadlessSurface, {
        ...control,
        modal: true,
        backdropClassName: names.value.filtersBackdrop,
        drawerClassName: names.value.filtersDrawer,
      }),
  };
  return () =>
    model.value
      ? FilterPanelChrome({
          model: model.value,
          controls,
          classNames: names.value,
        })
      : null;
}

export const HeadlessFiltersPanel = defineComponent({
  name: "HeadlessFiltersPanel",
  props: {
    /** The widgets the panel draws its fields with. */
    widgets: {
      type: Array as PropType<readonly FilterWidget[]>,
      required: true,
    },
  },
  setup: useHeadlessFiltersPanel,
});
