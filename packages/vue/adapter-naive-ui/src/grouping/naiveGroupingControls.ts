import {
  type DataTableClassNames,
  type GroupingPanelSlots,
  toVueAttrs,
} from "@adapttable/vue/adapter";
import { NCard, NCheckbox, NFlex, NTag, NText, useThemeVars } from "naive-ui";
import { computed, type ComputedRef, h } from "vue";

import { naiveButton } from "../controls/button";
import { naiveSelect } from "../controls/select";
function aggregationOption(
  option: { value: string; label: string; checked: boolean },
  disabled: boolean | undefined,
  onToggle: (value: string, checked: boolean) => void
) {
  return h(
    NCheckbox,
    {
      key: option.value,
      checked: option.checked,
      disabled,
      "data-adapttable-part": "grouping-aggregation-option",
      "onUpdate:checked": (checked: boolean) => onToggle(option.value, checked),
    },
    { default: () => option.label }
  );
}
/**
 * The panel's controls. Call it while the panel sets up: the drop targets
 * take their colours from the Naive UI theme in force around the panel.
 */
export function naiveGroupingControls(
  names: ComputedRef<DataTableClassNames>
): GroupingPanelSlots {
  const theme = useThemeVars();
  const targetColors = computed(() => ({
    "--adapttable-naive-primary": theme.value.primaryColor,
    "--adapttable-naive-error": theme.value.errorColor,
  }));
  return {
    Surface: ({ children, label, mobile, ...attrs }) =>
      h(
        NCard,
        {
          ...toVueAttrs(attrs),
          size: "small",
          class: [
            "adapttable-naive-ui-grouping-layout",
            names.value.groupingPanel,
          ],
          style: targetColors.value,
          role: "group",
          "aria-label": label,
          "data-mobile": mobile ? "" : undefined,
        },
        {
          default: () => [
            h(
              "span",
              { class: "adapttable-naive-ui-grouping-layout-label" },
              label
            ),
            children,
          ],
        }
      ),
    DropZone: ({ label, empty, active, dragging, dropProps, ...attrs }) =>
      h(
        NTag,
        {
          ...attrs,
          ...toVueAttrs({ ...dropProps }),
          class: names.value.groupingDropZone,
          "aria-label": label,
          "data-empty": empty ? "" : undefined,
          "data-active": active ? "" : undefined,
          "data-dragging": dragging ? "" : undefined,
        },
        { default: () => (empty ? label : "") }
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
      // The tag is the chip. Its own close button takes no label, part or
      // class, so the remove control stays a button of the kit inside it.
      h(
        NTag,
        {
          ...attrs,
          class: names.value.groupingChip,
          "data-level": level,
        },
        {
          default: () => [
            naiveButton(
              {
                ...toVueAttrs({ ...dragProps }),
                ...toVueAttrs({ ...keyboardProps }),
                class: names.value.groupingChipHandle,
                "data-adapttable-part": "grouping-chip-handle",
              },
              `${level}. ${label}`,
              { text: true }
            ),
            naiveButton(
              {
                class: names.value.groupingChipRemove,
                "aria-label": removeLabel,
                "data-adapttable-part": "grouping-chip-remove",
                onClick: onRemove,
              },
              "×",
              { text: true }
            ),
          ],
        }
      ),
    Select: ({ label, value, options, onChange, disabled, ...attrs }) =>
      naiveSelect({
        value,
        options:
          value === ""
            ? [{ value: "", label, disabled: true }, ...options]
            : options,
        onChange,
        attrs: {
          ...attrs,
          class:
            attrs["data-adapttable-part"] === "grouping-add"
              ? names.value.groupingAdd
              : names.value.groupingAggregationOperation,
          disabled,
          "aria-label": label,
          placeholder: label,
        },
      }),
    RemoveZone: ({ label, active, dropProps, ...attrs }) =>
      h(
        NTag,
        {
          ...attrs,
          ...toVueAttrs({ ...dropProps }),
          class: names.value.groupingRemoveZone,
          "aria-label": label,
          "data-active": active ? "" : undefined,
        },
        { default: () => label }
      ),
    AggregationItem: ({ label, readOnly, readOnlyLabel, children, ...attrs }) =>
      h(
        NFlex,
        {
          ...attrs,
          inline: true,
          align: "center",
          class: names.value.groupingAggregationItem,
          "data-read-only": readOnly ? "" : undefined,
        },
        {
          default: () => [
            h(NText, null, { default: () => label }),
            readOnly ? h(NTag, null, { default: () => readOnlyLabel }) : null,
            children,
          ],
        }
      ),
    AggregationRemove: ({ label, onRemove, ...attrs }) =>
      naiveButton(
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
        NFlex,
        {
          ...attrs,
          role: "group",
          "aria-label": label,
          class: names.value.groupingAggregationAdd,
        },
        {
          default: () =>
            options.map((option) =>
              aggregationOption(option, disabled, onToggle)
            ),
        }
      ),
    AggregationRestore: ({ label, disabled, onRestore, ...attrs }) =>
      naiveButton(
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
