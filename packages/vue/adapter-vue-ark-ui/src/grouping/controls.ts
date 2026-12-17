import { type GroupingPanelSlots, toVueAttrs } from "@adapttable/vue/adapter";
import { ark } from "@ark-ui/vue/factory";
import { h, type Ref } from "vue";

import { arkButton } from "../controls/basic";
import { arkCheckbox } from "../controls/checkbox";
import { arkSelect } from "../controls/select";
import type { DataTableClassNames } from "../types";

export function arkGroupingControls(
  names: Readonly<Ref<DataTableClassNames>>
): GroupingPanelSlots {
  return {
    Surface: ({ children, label, mobile, ...attrs }) =>
      h(
        "section",
        {
          ...toVueAttrs(attrs),
          class: [
            "adapttable-ark-ui-grouping",
            "adapttable-ark-ui-grouping-layout",
            names.value.groupingPanel,
          ],
          "aria-label": label,
          "data-mobile": mobile ? "" : undefined,
        },
        [
          h(
            "span",
            { class: "adapttable-ark-ui-grouping-layout-label" },
            label
          ),
          children,
        ]
      ),
    DropZone: ({ label, empty, active, dragging, dropProps, ...attrs }) =>
      h(
        ark.span,
        {
          ...attrs,
          ...toVueAttrs({ ...dropProps }),
          "aria-label": label,
          class: ["adapttable-ark-ui-group-drop", names.value.groupingDropZone],
          "data-empty": empty ? "" : undefined,
          "data-active": active ? "" : undefined,
          "data-dragging": dragging ? "" : undefined,
        },
        { default: () => (empty ? label : null) }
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
        "span",
        {
          ...attrs,
          class: ["adapttable-ark-ui-group-chip", names.value.groupingChip],
          "data-level": level,
        },
        [
          arkButton(
            {
              ...toVueAttrs({ ...dragProps }),
              ...toVueAttrs({ ...keyboardProps }),
              class: names.value.groupingChipHandle,
              "data-adapttable-part": "grouping-chip-handle",
            },
            [h("span", { "aria-hidden": true }, `${level} · `), label]
          ),
          arkButton(
            {
              class: names.value.groupingChipRemove,
              "data-adapttable-part": "grouping-chip-remove",
              "aria-label": removeLabel,
              onClick: onRemove,
            },
            "×"
          ),
        ]
      ),
    Select: ({ label, value, options, onChange, disabled, ...attrs }) =>
      arkSelect({
        value,
        onChange,
        options: [{ value: "", label }, ...options],
        attrs: {
          ...attrs,
          "aria-label": label,
          disabled,
          class:
            attrs["data-adapttable-part"] === "grouping-add"
              ? names.value.groupingAdd
              : names.value.groupingAggregationOperation,
        },
      }),
    RemoveZone: ({ label, active, dropProps, ...attrs }) =>
      h(
        ark.div,
        {
          ...attrs,
          ...toVueAttrs({ ...dropProps }),
          class: [
            "adapttable-ark-ui-group-remove",
            names.value.groupingRemoveZone,
          ],
          "data-active": active ? "" : undefined,
        },
        { default: () => label }
      ),
    AggregationItem: ({ label, readOnly, readOnlyLabel, children, ...attrs }) =>
      h(
        "span",
        {
          ...attrs,
          class: [
            "adapttable-ark-ui-aggregation",
            names.value.groupingAggregationItem,
          ],
        },
        [h("strong", label), readOnly ? h("small", readOnlyLabel) : children]
      ),
    AggregationRemove: ({ label, onRemove, ...attrs }) =>
      arkButton(
        {
          ...attrs,
          class: names.value.groupingAggregationRemove,
          "aria-label": label,
          onClick: onRemove,
        },
        "×"
      ),
    AggregationPicker: ({ label, options, onToggle, disabled, ...attrs }) =>
      h(
        "fieldset",
        {
          ...attrs,
          class: [
            "adapttable-ark-ui-aggregate-picker",
            names.value.groupingAggregationAdd,
          ],
          disabled,
        },
        [
          h("legend", label),
          ...options.map((option) =>
            h("label", { key: option.value }, [
              arkCheckbox({
                attrs: {
                  "aria-label": option.label,
                  "data-adapttable-part": "grouping-aggregation-option",
                  disabled,
                },
                checked: option.checked,
                onChange: (checked) => onToggle(option.value, checked),
              }),
              option.label,
            ])
          ),
        ]
      ),
    AggregationRestore: ({ label, disabled, onRestore, ...attrs }) =>
      arkButton(
        {
          ...attrs,
          class: names.value.groupingAggregationsRestore,
          disabled,
          onClick: onRestore,
        },
        label
      ),
  };
}
