import {
  type GroupingPanelSlots,
  groupingPanelSlots,
} from "@adapttable/vue/adapter";
import { Tag } from "ant-design-vue";
import { type ComputedRef, h } from "vue";

import { antdButton } from "../controls/button";
import AntdCheckbox from "../controls/AntdCheckbox.vue";
import AntdSelect from "../controls/AntdSelect.vue";
import { AntdCard } from "../presentation/AntdCard";
import type { DataTableClassNames } from "../types";

export function antdGroupingControls(
  names: ComputedRef<DataTableClassNames>
): GroupingPanelSlots {
  return groupingPanelSlots(() => names.value, {
    className: "adapttable-ant-design-vue-grouping",
    surface: (attrs, children) => h(AntdCard, { attrs }, { default: children }),
    chip: (attrs, children) => h(Tag, attrs, { default: children }),
    button: (attrs, content, quiet) =>
      antdButton(
        quiet ? { ...attrs, text: true, size: "small" } : attrs,
        content
      ),
    select: (attrs, { label, value, options, onChange }) =>
      h(AntdSelect, { ...attrs, value, options, placeholder: label, onChange }),
    checkbox: (attrs, control) =>
      h(AntdCheckbox, { ...attrs, ...control, labelVisible: true }),
  });
}
