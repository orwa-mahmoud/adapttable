import {
  type ActiveFilterChipsSlotProps,
  FilterChipsChrome,
} from "@adapttable/vue/adapter";
import { defineComponent } from "vue";

import { useClassNames } from "../classNamesContext";
import { vuesticButton } from "../controls/button";

export const VuesticFilterChips = defineComponent(
  (props: ActiveFilterChipsSlotProps) => {
    const names = useClassNames();
    return () =>
      FilterChipsChrome({
        ...props,
        classNames: names.value,
        slots: {
          Remove: ({ attrs }) =>
            vuesticButton({ ...attrs, text: true, size: "small" }, "×"),
          Clear: ({ attrs, label }) =>
            vuesticButton({ ...attrs, text: true, size: "small" }, label),
        },
      });
  },
  {
    name: "VuesticFilterChips",
    props: ["chips", "labels", "onClearAll"],
  }
);
