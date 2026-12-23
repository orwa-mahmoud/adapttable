import {
  type ActiveFilterChipsSlotProps,
  type DataTableClassNames,
  type FilterChipButtonProps,
  FilterChipsChrome,
} from "@adapttable/vue/adapter";
import { X } from "@lucide/vue";
import { defineComponent, h, type PropType } from "vue";

import Badge from "../components/badge/Badge.vue";
import { Button } from "../components/button";
import { shadcnControlAttrs } from "../controls";
import { cn } from "../lib/utils";
import { filterClassNames } from "./presentation";

const remove = (control: FilterChipButtonProps) =>
  h(
    Button,
    {
      ...shadcnControlAttrs(control.attrs),
      variant: "ghost",
      size: "icon",
      class: cn("size-11 sm:size-8", control.attrs.class as string | undefined),
    },
    () => h(X, { class: "size-3.5", "aria-hidden": true })
  );

/** Props for the shadcn-vue active filter chips. */
export interface FilterChipsProps extends ActiveFilterChipsSlotProps {
  readonly classNames?: DataTableClassNames;
}
export const FilterChips = defineComponent(
  (props: FilterChipsProps) => () =>
    FilterChipsChrome({
      ...props,
      classNames: filterClassNames(props.classNames),
      slots: {
        Remove: remove,
        Chip: ({ label, remove: control }) =>
          h(Badge, { class: "gap-1 py-0 pe-0 ps-2 text-sm" }, () => [
            label,
            remove(control),
          ]),
        Clear: (control) =>
          h(
            Button,
            {
              ...shadcnControlAttrs(control.attrs),
              variant: "ghost",
              class: cn(
                "min-h-11 sm:min-h-9",
                control.attrs.class as string | undefined
              ),
            },
            () => control.label
          ),
      },
    }),
  {
    name: "ShadcnFilterChips",
    props: {
      chips: { type: Array as PropType<FilterChipsProps["chips"]> },
      labels: { type: Object as PropType<FilterChipsProps["labels"]> },
      onClearAll: {
        type: Function as PropType<FilterChipsProps["onClearAll"]>,
      },
      classNames: { type: Object as PropType<FilterChipsProps["classNames"]> },
    },
  }
);
