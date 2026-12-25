import {
  type GroupingPanelSlots,
  groupingPanelSlots,
} from "@adapttable/vue/adapter";
import { type ComputedRef, h } from "vue";

import type { DataTableClassNames } from "../types";

export function nativeGroupingControls(
  names: ComputedRef<DataTableClassNames>
): GroupingPanelSlots {
  return groupingPanelSlots(() => names.value, {
    className: "adapttable-vue-unstyled-grouping-layout",
    surface: (attrs, children) => h("div", attrs, children()),
    chip: (attrs, children) => h("span", attrs, children()),
    button: (attrs, content) => h("button", attrs, content),
    select: (attrs, { label, value, options, onChange }) =>
      h(
        "select",
        {
          ...attrs,
          value,
          onChange: (event: Event) => {
            const target = event.target;
            if (target instanceof HTMLSelectElement) {
              onChange(target.value);
              target.value = value;
            }
          },
        },
        [
          value === "" ? h("option", { value: "" }, label) : null,
          ...options.map((option) =>
            h(
              "option",
              { value: option.value, key: option.value },
              option.label
            )
          ),
        ]
      ),
    checkbox: (
      { key, "data-adapttable-part": part },
      { label, checked, onChange }
    ) =>
      h("label", { key }, [
        h("input", {
          type: "checkbox",
          "data-adapttable-part": part,
          checked,
          onChange: (event: Event) => {
            if (event.target instanceof HTMLInputElement)
              onChange(event.target.checked);
          },
        }),
        label,
      ]),
  });
}
