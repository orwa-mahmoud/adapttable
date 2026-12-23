import {
  type ActiveFilterChipsSlotProps,
  type FilterChipButtonProps,
  FilterChipsChrome,
  useDataTableClassNames,
} from "@adapttable/vue/adapter";
import { QChip } from "quasar";
import { defineComponent, h, type PropType } from "vue";

import QuasarButton from "../controls/QuasarButton.vue";
export const QuasarFilterChips = defineComponent(
  (props: ActiveFilterChipsSlotProps) => {
    const names = useDataTableClassNames();
    const remove = ({ attrs }: FilterChipButtonProps) =>
      h(
        QuasarButton,
        { attrs: { ...attrs, round: true, dense: true } },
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
              QChip,
              {
                color: "primary",
                outline: true,
                square: true,
                class: "adapttable-quasar-chip",
              },
              { default: () => [label, remove(control)] }
            ),
          Clear: ({ attrs, label }) => h(QuasarButton, { attrs, label }),
        },
      });
  },
  {
    name: "QuasarFilterChips",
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
