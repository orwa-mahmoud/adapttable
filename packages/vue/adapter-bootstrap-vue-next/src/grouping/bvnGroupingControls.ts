import {
  type GroupingPanelSlots,
  groupingPanelSlots,
} from "@adapttable/vue/adapter";
import { BBadge } from "bootstrap-vue-next";
import { type ComputedRef, h } from "vue";

import { bvnButton } from "../controls/button";
import BvnCheckbox from "../controls/BvnCheckbox.vue";
import BvnSelect from "../controls/BvnSelect.vue";
import { BvnCard } from "../presentation/BvnCard";
import type { DataTableClassNames } from "../types";

export function bvnGroupingControls(
  names: ComputedRef<DataTableClassNames>
): GroupingPanelSlots {
  return groupingPanelSlots(() => names.value, {
    className: "adapttable-bootstrap-vue-next-grouping",
    surface: (attrs, children) => h(BvnCard, { attrs }, { default: children }),
    chip: (attrs, children) =>
      h(
        BBadge,
        {
          ...attrs,
          // Bootstrap's own surface colours, which follow its dark mode.
          variant: null,
          textVariant: "body",
          class: ["bg-body-secondary", attrs.class],
        },
        { default: children }
      ),
    button: (attrs, content, quiet) =>
      bvnButton(quiet ? { ...attrs, text: true } : attrs, content),
    select: (attrs, { label, value, options, onChange }) =>
      h(BvnSelect, {
        ...attrs,
        value,
        options: [{ value: "", label }, ...options],
        onChange,
      }),
    checkbox: (attrs, control) =>
      h(BvnCheckbox, { ...attrs, ...control, labelVisible: true }),
  });
}
