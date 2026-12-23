import {
  type ActiveFilterChipsSlotProps,
  FilterChipsChrome,
} from "@adapttable/vue/adapter";
import { ElTag } from "element-plus";
import { defineComponent, h, type PropType } from "vue";

import { useClassNames } from "../classNamesContext";
import { elementButton } from "../controls/button";

export const ElementFilterChips = defineComponent(
  (props: ActiveFilterChipsSlotProps) => {
    const names = useClassNames();
    return () =>
      FilterChipsChrome({
        ...props,
        classNames: names.value,
        slots: {
          Remove: ({ attrs }) =>
            elementButton({ ...attrs, text: true, size: "small" }, "×"),
          Clear: ({ attrs, label }) =>
            elementButton({ ...attrs, text: true, size: "small" }, label),
          // Element Plus's own tag, with the remove control inside it.
          Chip: ({ label, remove }) =>
            h(
              ElTag,
              { disableTransitions: true },
              {
                default: () => [
                  label,
                  elementButton(
                    { ...remove.attrs, text: true, size: "small" },
                    "×"
                  ),
                ],
              }
            ),
        },
      });
  },
  {
    name: "ElementFilterChips",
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
