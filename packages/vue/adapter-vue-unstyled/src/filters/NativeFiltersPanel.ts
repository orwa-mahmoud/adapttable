import {
  elementRef,
  FilterPanelChrome,
  type FilterPanelSlots,
  filterViewKey,
  type FilterWidget,
  filterWidgetComponent,
  funnelGlyph,
  useFeatureState,
} from "@adapttable/vue/adapter";
import { defineComponent, h, type PropType } from "vue";

import { useClassNames } from "../classNamesContext";
import { NativeFilterSurface } from "./NativeFilterSurface";
import { NativeFilterTree } from "./NativeFilterTree";

function useNativeFiltersPanel(props: {
  readonly widgets: readonly FilterWidget[];
}) {
  const widgets = props.widgets;
  const names = useClassNames();
  const model = useFeatureState(filterViewKey<unknown>());
  const buttonClassName = (part: string): string | undefined => {
    if (part === "filters-clear") return names.value.filtersClear;
    if (part === "filters-close") return names.value.filtersClose;
    return names.value.filtersDone;
  };
  const controls: FilterPanelSlots<unknown> = {
    Trigger: (trigger) =>
      h(
        "button",
        {
          ...trigger.attrs,
          type: "button",
          ref: elementRef(trigger.triggerRef),
          class: names.value.filtersButton,
          onPointerdown: trigger.onPointerDown,
          onClick: trigger.onClick,
        },
        [
          funnelGlyph(
            {
              "data-adapttable-part": "filters-icon",
              class: names.value.filtersIcon,
              width: 16,
              height: 16,
              "aria-hidden": "true",
              focusable: "false",
            },
            {}
          ),
          trigger.label,
          trigger.count
            ? h(
                "span",
                {
                  "data-adapttable-part": "filters-count",
                  class: names.value.filtersCount,
                },
                ` (${trigger.count})`
              )
            : null,
        ]
      ),
    Button: (button) =>
      h(
        "button",
        {
          type: "button",
          "data-adapttable-part": button.part,
          disabled: button.disabled,
          class: buttonClassName(button.part),
          onClick: button.onClick,
        },
        button.label
      ),
    Tree: (tree) => h(NativeFilterTree, { ...tree, classNames: names.value }),
    Field: (field) =>
      h(filterWidgetComponent(field.def, field.registry, widgets), {
        ...field,
      }),
    Popover: (surface) => h(NativeFilterSurface, { ...surface, modal: false }),
    Drawer: (surface) =>
      h(NativeFilterSurface, {
        ...surface,
        modal: true,
        backdropLabel: model.value?.labels.cancel,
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

export const NativeFiltersPanel = defineComponent({
  name: "NativeFiltersPanel",
  props: {
    /** The widgets the panel draws its fields with. */
    widgets: {
      type: Array as PropType<readonly FilterWidget[]>,
      required: true,
    },
  },
  setup: useNativeFiltersPanel,
});
