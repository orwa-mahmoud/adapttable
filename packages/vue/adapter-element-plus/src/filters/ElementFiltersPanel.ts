import {
  FilterPanelChrome,
  type FilterPanelSlots,
  filterViewKey,
  type FilterWidget,
  filterWidgetComponent,
  funnelGlyph,
  useFeatureState,
} from "@adapttable/vue/adapter";
import { ElIcon, ElTag } from "element-plus";
import { defineComponent, h, type PropType } from "vue";

import { useClassNames } from "../classNamesContext";
import { elementButton } from "../controls/button";
import { ElementFilterSurface } from "./ElementFilterSurface";
import { ElementFilterTree } from "./ElementFilterTree";

function useElementFiltersPanel(props: {
  readonly widgets: readonly FilterWidget[];
}) {
  const widgets = props.widgets;
  const names = useClassNames();
  const model = useFeatureState(filterViewKey<unknown>());
  const controls: FilterPanelSlots<unknown> = {
    Trigger: (control) =>
      elementButton(
        {
          ...control.attrs,
          ref: control.triggerRef,
          class: names.value.filtersButton,
          onPointerdown: control.onPointerDown,
          onClick: control.onClick,
        },
        [
          h(
            ElIcon,
            {
              "data-adapttable-part": "filters-icon",
              class: names.value.filtersIcon,
              "aria-hidden": "true",
            },
            {
              default: () => funnelGlyph({ focusable: "false" }, {}),
            }
          ),
          // A span beside the icon takes Element Plus's own spacing.
          h("span", control.label),
          control.count
            ? h(
                ElTag,
                {
                  "data-adapttable-part": "filters-count",
                  class: names.value.filtersCount,
                  size: "small",
                  round: true,
                },
                { default: () => control.count }
              )
            : null,
        ]
      ),
    Button: (control) =>
      elementButton(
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
    Tree: (tree) => h(ElementFilterTree, { ...tree, classNames: names.value }),
    Popover: (surface) => h(ElementFilterSurface, { ...surface, modal: false }),
    Drawer: (surface) =>
      h(ElementFilterSurface, {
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

export const ElementFiltersPanel = defineComponent({
  name: "ElementFiltersPanel",
  props: {
    /** The widgets the panel draws its fields with. */
    widgets: {
      type: Array as PropType<readonly FilterWidget[]>,
      required: true,
    },
  },
  setup: useElementFiltersPanel,
});
