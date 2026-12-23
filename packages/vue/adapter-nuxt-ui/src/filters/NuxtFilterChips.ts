import {
  type ActiveFilterChipsSlotProps,
  type FilterChipButtonProps,
  FilterChipsChrome,
  useDataTableClassNames,
} from "@adapttable/vue/adapter";
import UBadge from "@nuxt/ui/components/Badge.vue";
import { defineComponent, h, type PropType } from "vue";

import NuxtButton from "../controls/NuxtButton.vue";
export const NuxtFilterChips = defineComponent(
  (props: ActiveFilterChipsSlotProps) => {
    const names = useDataTableClassNames();
    const remove = ({ attrs }: FilterChipButtonProps) =>
      h(
        NuxtButton,
        { attrs: { ...attrs, variant: "ghost", color: "primary" } },
        () => "×"
      );
    return () =>
      FilterChipsChrome({
        ...props,
        classNames: names.value,
        slots: {
          Remove: remove,
          Chip: ({ label, remove: control }) =>
            h(
              UBadge,
              {
                color: "primary",
                variant: "subtle",
                size: "lg",
                class: "adapttable-nuxt-chip",
              },
              () => [label, remove(control)]
            ),
          Clear: ({ attrs, label }) => h(NuxtButton, { attrs }, () => label),
        },
      });
  },
  {
    name: "NuxtFilterChips",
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
