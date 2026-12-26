import {
  type GroupingPanelSlots,
  groupingPanelSlots,
} from "@adapttable/vue/adapter";
import { type ComputedRef, h } from "vue";
import { VaChip } from "vuestic-ui";

import { vuesticButton } from "../controls/button";
import VuesticCheckbox from "../controls/VuesticCheckbox.vue";
import VuesticSelect from "../controls/VuesticSelect.vue";
import { VuesticCard } from "../presentation/VuesticCard";
import type { DataTableClassNames } from "../types";

export function vuesticGroupingControls(
  names: ComputedRef<DataTableClassNames>
): GroupingPanelSlots {
  return groupingPanelSlots(() => names.value, {
    className: "adapttable-vuestic-ui-grouping",
    surface: (attrs, children) =>
      h(VuesticCard, { attrs }, { default: children }),
    chip: (attrs, children) =>
      h(
        VaChip,
        { ...attrs, size: "small", outline: true },
        { default: children }
      ),
    button: (attrs, content, quiet) =>
      vuesticButton(
        quiet ? { ...attrs, text: true, size: "small" } : attrs,
        content
      ),
    select: (attrs, { label, value, options, onChange }) =>
      h(VuesticSelect, {
        ...attrs,
        value,
        options,
        placeholder: label,
        onChange,
      }),
    checkbox: (attrs, control) =>
      h(VuesticCheckbox, { ...attrs, ...control, labelVisible: true }),
  });
}
