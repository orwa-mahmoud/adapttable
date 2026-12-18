import {
  type ActiveFilterChipsSlotProps,
  FilterChipsChrome,
} from "@adapttable/vue/adapter";
import { defineComponent, type PropType } from "vue";

import { useArkClasses } from "../context";
import { arkButton } from "../controls/basic";

export const ArkFilterChips = defineComponent(
  (props: ActiveFilterChipsSlotProps) => {
    const names = useArkClasses();
    return () =>
      FilterChipsChrome({
        ...props,
        classNames: names.value,
        slots: {
          Remove: ({ attrs }) => arkButton(attrs, "×"),
          Clear: ({ attrs, label }) => arkButton(attrs, label),
        },
      });
  },
  {
    name: "ArkFilterChips",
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
