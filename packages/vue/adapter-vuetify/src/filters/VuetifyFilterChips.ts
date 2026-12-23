import {
  type ActiveFilterChipsSlotProps,
  type FilterChipButtonProps,
  FilterChipsChrome,
} from "@adapttable/vue/adapter";
import { defineComponent, h, type PropType } from "vue";
import { VBtn } from "vuetify/components/VBtn";
import { VChip } from "vuetify/components/VChip";
import { VIcon } from "vuetify/components/VIcon";

import { useClassNames } from "../classNamesContext";
import { VuetifySurface } from "../table/VuetifySurface";

export const VuetifyFilterChips = defineComponent(
  (props: ActiveFilterChipsSlotProps) => {
    const names = useClassNames();
    const remove = ({ attrs }: FilterChipButtonProps) =>
      h(
        VuetifySurface,
        {
          component: VBtn,
          attrs: {
            ...attrs,
            icon: true,
            size: "x-small",
            variant: "text",
          },
        },
        () => h(VIcon, { icon: "$close", size: 14, "aria-hidden": true })
      );
    return () =>
      FilterChipsChrome({
        ...props,
        classNames: names.value,
        slots: {
          Remove: remove,
          Chip: ({ label, remove: control }) =>
            h(
              VChip,
              { size: "small", variant: "tonal", color: "primary" },
              { default: () => label, append: () => remove(control) }
            ),
          Clear: ({ attrs, label }) =>
            h(
              VuetifySurface,
              {
                component: VBtn,
                attrs: { ...attrs, size: "small", variant: "text" },
              },
              () => label
            ),
        },
      });
  },
  {
    name: "VuetifyFilterChips",
    props: {
      chips: { type: Array as PropType<ActiveFilterChipsSlotProps["chips"]> },
      labels: {
        type: Object as PropType<ActiveFilterChipsSlotProps["labels"]>,
      },
      onClearAll: {
        type: Function as PropType<ActiveFilterChipsSlotProps["onClearAll"]>,
      },
    },
  }
);
