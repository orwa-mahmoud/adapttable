import {
  FilterPanelChrome,
  type FilterPanelSlots,
  filterViewKey,
  type FilterWidget,
  filterWidgetComponent,
  useFeatureState,
} from "@adapttable/vue/adapter";
import { defineComponent, h, type PropType } from "vue";
import { VaChip } from "vuestic-ui";

import { useClassNames } from "../classNamesContext";
import { vuesticButton } from "../controls/button";
import { vuesticIcon } from "../controls/icon";
import { VuesticFilterSurface } from "./VuesticFilterSurface";
import { VuesticFilterTree } from "./VuesticFilterTree";

function useVuesticFiltersPanel(props: {
  readonly widgets: readonly FilterWidget[];
}) {
  const widgets = props.widgets;
  const names = useClassNames();
  const model = useFeatureState(filterViewKey<unknown>());
  const controls: FilterPanelSlots<unknown> = {
    Trigger: (control) =>
      vuesticButton(
        {
          ...control.attrs,
          ref: control.triggerRef,
          class: names.value.filtersButton,
          onPointerdown: control.onPointerDown,
          onClick: control.onClick,
        },
        [
          vuesticIcon(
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
                VaChip,
                {
                  size: "small",
                  "data-adapttable-part": "filters-count",
                  class: names.value.filtersCount,
                },
                { default: () => control.count }
              )
            : null,
        ]
      ),
    Button: (control) =>
      vuesticButton(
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
    Tree: (tree) => h(VuesticFilterTree, { ...tree, classNames: names.value }),
    Popover: (surface) => h(VuesticFilterSurface, { ...surface, modal: false }),
    Drawer: (surface) =>
      h(VuesticFilterSurface, {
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

export const VuesticFiltersPanel = defineComponent({
  name: "VuesticFiltersPanel",
  props: {
    /** The widgets the panel draws its fields with. */
    widgets: {
      type: Array as PropType<readonly FilterWidget[]>,
      required: true,
    },
  },
  setup: useVuesticFiltersPanel,
});
