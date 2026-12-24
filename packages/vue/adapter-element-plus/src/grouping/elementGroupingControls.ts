import {
  groupingAggregationItem,
  type GroupingPanelSlots,
  groupingRemoveZone,
  toVueAttrs,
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
  return {
    Surface: ({ children, label, mobile, ...attrs }) =>
      h(
        ElementCard,
        {
          attrs: {
            ...toVueAttrs(attrs),
            class: ["adapttable-element-grouping", names.value.groupingPanel],
            role: "group",
            "aria-label": label,
            "data-mobile": mobile ? "" : undefined,
          },
        },
        {
          default: () => [
            h("span", { class: "adapttable-element-grouping-label" }, label),
            children,
          ],
        }
      ),
    DropZone: ({ label, empty, active, dragging, dropProps, ...attrs }) =>
      h(
        "span",
        {
          ...attrs,
          ...toVueAttrs({ ...dropProps }),
          class: names.value.groupingDropZone,
          "aria-label": label,
          "data-empty": empty ? "" : undefined,
          "data-active": active ? "" : undefined,
          "data-dragging": dragging ? "" : undefined,
        },
        empty ? label : ""
      ),
    Chip: ({
      label,
      level,
      dragProps,
      keyboardProps,
      onRemove,
      removeLabel,
      ...attrs
    }) =>
      h(
        ElTag,
        {
          ...attrs,
          class: names.value.groupingChip,
          "data-level": level,
          size: "large",
        },
        {
          default: () => [
            elementButton(
              {
                ...toVueAttrs({ ...dragProps }),
                ...toVueAttrs({ ...keyboardProps }),
                type: "button",
                text: true,
                size: "small",
                class: names.value.groupingChipHandle,
                "data-adapttable-part": "grouping-chip-handle",
              },
              `${level}. ${label}`
            ),
            elementButton(
              {
                type: "button",
                text: true,
                size: "small",
                class: names.value.groupingChipRemove,
                "aria-label": removeLabel,
                "data-adapttable-part": "grouping-chip-remove",
                onClick: onRemove,
              },
              "×"
            ),
          ],
        }
      ),
    Select: ({ label, value, options, onChange, disabled, ...attrs }) =>
      h(ElementSelect, {
        ...attrs,
        value,
        options,
        disabled,
        placeholder: label,
        "aria-label": label,
        class:
          attrs["data-adapttable-part"] === "grouping-add"
            ? names.value.groupingAdd
            : names.value.groupingAggregationOperation,
        onChange,
      }),
    RemoveZone: groupingRemoveZone(() => names.value),
    AggregationItem: groupingAggregationItem(() => names.value),
    AggregationRemove: ({ label, onRemove, ...attrs }) =>
      elementButton(
        {
          ...attrs,
          type: "button",
          text: true,
          size: "small",
          class: names.value.groupingAggregationRemove,
          "aria-label": label,
          onClick: onRemove,
        },
        "×"
      ),
    AggregationPicker: ({ label, options, onToggle, disabled, ...attrs }) =>
      h(
        "fieldset",
        { ...attrs, class: names.value.groupingAggregationAdd, disabled },
        [
          h("legend", label),
          ...options.map((option) =>
            h(ElementCheckbox, {
              key: option.value,
              checked: option.checked,
              label: option.label,
              labelVisible: true,
              disabled,
              "data-adapttable-part": "grouping-aggregation-option",
              onChange: (checked: boolean) => onToggle(option.value, checked),
            })
          ),
        ]
      ),
    AggregationRestore: ({ label, disabled, onRestore, ...attrs }) =>
      elementButton(
        {
          ...attrs,
          type: "button",
          class: names.value.groupingAggregationsRestore,
          disabled,
          onClick: onRestore,
        },
        label
      ),
  };
}
