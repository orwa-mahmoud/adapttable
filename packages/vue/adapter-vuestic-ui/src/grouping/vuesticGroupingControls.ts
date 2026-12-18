import { type GroupingPanelSlots, toVueAttrs } from "@adapttable/vue/adapter";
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
  return {
    Surface: ({ children, label, mobile, ...attrs }) =>
      h(
        VuesticCard,
        {
          attrs: {
            ...toVueAttrs(attrs),
            class: [
              "adapttable-vuestic-ui-grouping",
              names.value.groupingPanel,
            ],
            role: "group",
            "aria-label": label,
            "data-mobile": mobile ? "" : undefined,
          },
        },
        {
          default: () => [
            h("span", { class: "adapttable-vuestic-ui-grouping-label" }, label),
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
        VaChip,
        {
          ...attrs,
          size: "small",
          outline: true,
          class: names.value.groupingChip,
          "data-level": level,
        },
        {
          default: () => [
            vuesticButton(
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
            vuesticButton(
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
      h(VuesticSelect, {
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
    RemoveZone: ({ label, active, dropProps, ...attrs }) =>
      h(
        "span",
        {
          ...attrs,
          ...toVueAttrs({ ...dropProps }),
          class: names.value.groupingRemoveZone,
          "aria-label": label,
          "data-active": active ? "" : undefined,
        },
        label
      ),
    AggregationItem: ({ label, readOnly, readOnlyLabel, children, ...attrs }) =>
      h(
        "span",
        {
          ...attrs,
          class: names.value.groupingAggregationItem,
          "data-read-only": readOnly ? "" : undefined,
        },
        [h("span", label), readOnly ? h("span", readOnlyLabel) : null, children]
      ),
    AggregationRemove: ({ label, onRemove, ...attrs }) =>
      vuesticButton(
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
            h(VuesticCheckbox, {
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
      vuesticButton(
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
