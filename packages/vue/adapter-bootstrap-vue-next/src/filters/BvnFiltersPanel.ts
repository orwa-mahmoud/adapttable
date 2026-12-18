import {
  FilterPanelChrome,
  type FilterPanelSlots,
  filterViewKey,
  type FilterWidget,
  filterWidgetComponent,
  useFeatureState,
} from "@adapttable/vue/adapter";
import { BBadge } from "bootstrap-vue-next";
import { defineComponent, h, type PropType } from "vue";

import { useClassNames } from "../classNamesContext";
import { bvnButton } from "../controls/button";
import { bvnIcon } from "../controls/icon";
import { BvnFilterSurface } from "./BvnFilterSurface";
import { BvnFilterTree } from "./BvnFilterTree";

function useBvnFiltersPanel(props: {
  readonly widgets: readonly FilterWidget[];
}) {
  const widgets = props.widgets;
  const names = useClassNames();
  const model = useFeatureState(filterViewKey<unknown>());
  const controls: FilterPanelSlots<unknown> = {
    Trigger: (control) =>
      bvnButton(
        {
          ...control.attrs,
          ref: control.triggerRef,
          class: names.value.filtersButton,
          onPointerdown: control.onPointerDown,
          onClick: control.onClick,
        },
        [
          bvnIcon(
            {
              "data-adapttable-part": "filters-icon",
              class: names.value.filtersIcon,
              "aria-hidden": "true",
            },
            h(
              "svg",
              {
                viewBox: "0 0 24 24",
                width: "1em",
                height: "1em",
                focusable: "false",
              },
              [
                h("path", {
                  d: "M3 4h18l-7 8v7l-4 2v-9z",
                  fill: "none",
                  stroke: "currentColor",
                }),
              ]
            )
          ),
          control.label,
          control.count
            ? h(
                BBadge,
                {
                  variant: "primary",
                  pill: true,
                  "data-adapttable-part": "filters-count",
                  class: names.value.filtersCount,
                },
                { default: () => control.count }
              )
            : null,
        ]
      ),
    Button: (control) =>
      bvnButton(
        {
          "data-adapttable-part": control.part,
          class: {
            "filters-clear": names.value.filtersClear,
            "filters-close": names.value.filtersClose,
            "filters-done": names.value.filtersDone,
          }[control.part],
          disabled: control.disabled,
          onClick: control.onClick,
        },
        control.label
      ),
    Field: (field) =>
      h(filterWidgetComponent(field.def, field.registry, widgets), {
        ...field,
        classNames: names.value,
      }),
    Tree: (tree) => h(BvnFilterTree, { ...tree, classNames: names.value }),
    Popover: (surface) => h(BvnFilterSurface, { ...surface, modal: false }),
    Drawer: (surface) =>
      h(BvnFilterSurface, {
        ...surface,
        modal: true,
        backdropClassName: names.value.filtersBackdrop,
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

export const BvnFiltersPanel = defineComponent({
  name: "BvnFiltersPanel",
  props: {
    /** The widgets the panel draws its fields with. */
    widgets: {
      type: Array as PropType<readonly FilterWidget[]>,
      required: true,
    },
  },
  setup: useBvnFiltersPanel,
});
