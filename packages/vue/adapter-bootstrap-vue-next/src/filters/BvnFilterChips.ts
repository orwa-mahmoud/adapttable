import {
  type ActiveFilterChipsSlotProps,
  FilterChipsChrome,
} from "@adapttable/vue/adapter";
import { BBadge } from "bootstrap-vue-next";
import { defineComponent, h, type PropType } from "vue";

import { useClassNames } from "../classNamesContext";
import { bvnButton } from "../controls/button";

export const BvnFilterChips = defineComponent(
  (props: ActiveFilterChipsSlotProps) => {
    const names = useClassNames();
    return () =>
      FilterChipsChrome({
        ...props,
        classNames: names.value,
        slots: {
          Remove: ({ attrs }) => bvnButton({ ...attrs, text: true }, "×"),
          Clear: ({ attrs, label }) =>
            bvnButton({ ...attrs, text: true }, label),
          // BootstrapVue Next's own badge, with the remove control inside it.
          Chip: ({ label, remove }) =>
            h(
              BBadge,
              {
                // Bootstrap's subtle primary pair keeps the link-styled remove
                // control readable inside the badge.
                variant: null,
                class:
                  "adapttable-bootstrap-vue-next-chip text-primary-emphasis bg-primary-subtle border border-primary-subtle",
              },
              {
                default: () => [
                  label,
                  bvnButton({ ...remove.attrs, text: true }, "×"),
                ],
              }
            ),
        },
      });
  },
  {
    name: "BvnFilterChips",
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
