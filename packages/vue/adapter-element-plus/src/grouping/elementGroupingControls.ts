import {
  type GroupingPanelSlots,
  groupingPanelSlots,
} from "@adapttable/vue/adapter";
import { ElTag } from "element-plus";
import { type ComputedRef, h } from "vue";

import { elementButton } from "../controls/button";
import ElementCheckbox from "../controls/ElementCheckbox.vue";
import ElementSelect from "../controls/ElementSelect.vue";
import { ElementCard } from "../presentation/ElementCard";
import type { DataTableClassNames } from "../types";

export function elementGroupingControls(
  names: ComputedRef<DataTableClassNames>
): GroupingPanelSlots {
  return groupingPanelSlots(() => names.value, {
    className: "adapttable-element-grouping",
    surface: (attrs, children) =>
      h(ElementCard, { attrs }, { default: children }),
    chip: (attrs, children) =>
      h(ElTag, { ...attrs, size: "large" }, { default: children }),
    button: (attrs, content, quiet) =>
      elementButton(
        quiet ? { ...attrs, text: true, size: "small" } : attrs,
        content
      ),
    select: (attrs, { label, value, options, onChange }) =>
      h(ElementSelect, {
        ...attrs,
        value,
        options,
        placeholder: label,
        onChange,
      }),
    checkbox: (attrs, control) =>
      h(ElementCheckbox, { ...attrs, ...control, labelVisible: true }),
  });
}
