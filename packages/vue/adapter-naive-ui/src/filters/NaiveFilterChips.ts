import {
  type ActiveFilterChipsSlotProps,
  type FilterChipButtonProps,
  FilterChipsChrome,
  useDataTableClassNames,
} from "@adapttable/vue/adapter";
import { NTag } from "naive-ui";
import { defineComponent, h, type PropType } from "vue";

import { naiveButton } from "../controls/button";

export const NaiveFilterChips = defineComponent(
  (props: ActiveFilterChipsSlotProps) => {
    const names = useDataTableClassNames();
    const remove = ({ attrs }: FilterChipButtonProps) =>
      naiveButton(attrs, "×", { text: true });
    return () =>
      FilterChipsChrome({
        ...props,
        classNames: names.value,
        slots: {
          Remove: remove,
          Chip: ({ label, remove: control }) =>
            h(
              NTag,
              { type: "primary", size: "medium", round: true, bordered: true },
              { default: () => [label, remove(control)] }
            ),
          Clear: ({ attrs, label }) => naiveButton(attrs, label),
        },
      });
  },
  {
    name: "NaiveFilterChips",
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
