import {
  type ActiveFilterChipsSlotProps,
  FilterChipsChrome,
} from "@adapttable/vue/adapter";
import { defineComponent } from "vue";

import { useHeadlessClasses } from "../context";
import { headlessButton } from "../controls/basic";

export const HeadlessFilterChips = defineComponent(
  (props: ActiveFilterChipsSlotProps) => {
    const names = useHeadlessClasses();
    return () =>
      FilterChipsChrome({
        ...props,
        classNames: names.value,
        slots: {
          Remove: ({ attrs }) => headlessButton(attrs, "×"),
          Clear: ({ attrs, label }) => headlessButton(attrs, label),
        },
      });
  },
  {
    name: "HeadlessFilterChips",
    props: ["chips", "labels", "onClearAll"],
  }
);
