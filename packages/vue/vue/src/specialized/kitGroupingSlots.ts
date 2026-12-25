/** The markup of the grouping panel, around a kit's own controls. */
import { h, type VNodeChild } from "vue";

import { type Attrs, toVueAttrs } from "../attrs";
import type { DataTableClassNames } from "../tableAdapterContracts";
import type { GroupingPanelSlots } from "./groupingPanel";
import { groupingAggregationItem, groupingRemoveZone } from "./groupingSlots";

type SelectProps = Parameters<GroupingPanelSlots["Select"]>[0];

/** What a kit draws the grouping panel with. @public */
export interface GroupingPanelKit {
  /** The kit's class for the panel; its caption takes the same with `-label`. */
  readonly className: string;
  readonly surface: (attrs: Attrs, children: () => VNodeChild[]) => VNodeChild;
  /** The tag of one grouped column, around its two buttons. */
  readonly chip: (attrs: Attrs, children: () => VNodeChild[]) => VNodeChild;
  /** A button; a `quiet` one stands inside a tag or beside a select. */
  readonly button: (
    attrs: Attrs,
    content: string,
    quiet: boolean
  ) => VNodeChild;
  readonly select: (
    attrs: Attrs,
    control: Pick<SelectProps, "label" | "value" | "options" | "onChange">
  ) => VNodeChild;
  /** A checkbox with its label beside it. */
  readonly checkbox: (
    attrs: Attrs & { readonly key: string },
    control: {
      readonly label: string;
      readonly checked: boolean;
      readonly onChange: (checked: boolean) => void;
    }
  ) => VNodeChild;
}

/**
 * The slots of `GroupingPanelChrome` in the markup the kits share.
 *
 * @param names - The table's class names.
 * @param kit - The kit's own card, tag, button, select and checkbox.
 * @returns The panel's slots.
 *
 * @public
 */
export function groupingPanelSlots(
  names: () => DataTableClassNames,
  kit: GroupingPanelKit
): GroupingPanelSlots {
  return {
    Surface: ({ children, label, mobile, ...attrs }) =>
      kit.surface(
        {
          ...toVueAttrs(attrs),
          class: [kit.className, names().groupingPanel],
          role: "group",
          "aria-label": label,
          "data-mobile": mobile ? "" : undefined,
        },
        () => [h("span", { class: `${kit.className}-label` }, label), children]
      ),
    DropZone: ({ label, empty, active, dragging, dropProps, ...attrs }) =>
      h(
        "span",
        {
          ...attrs,
          ...toVueAttrs({ ...dropProps }),
          class: names().groupingDropZone,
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
      kit.chip(
        { ...attrs, class: names().groupingChip, "data-level": level },
        () => [
          kit.button(
            {
              ...toVueAttrs({ ...dragProps }),
              ...toVueAttrs({ ...keyboardProps }),
              type: "button",
              class: names().groupingChipHandle,
              "data-adapttable-part": "grouping-chip-handle",
            },
            `${String(level)}. ${label}`,
            true
          ),
          kit.button(
            {
              type: "button",
              class: names().groupingChipRemove,
              "aria-label": removeLabel,
              "data-adapttable-part": "grouping-chip-remove",
              onClick: onRemove,
            },
            "×",
            true
          ),
        ]
      ),
    Select: ({ label, value, options, onChange, disabled, ...attrs }) =>
      kit.select(
        {
          ...attrs,
          class:
            attrs["data-adapttable-part"] === "grouping-add"
              ? names().groupingAdd
              : names().groupingAggregationOperation,
          disabled,
          "aria-label": label,
        },
        { label, value, options, onChange }
      ),
    RemoveZone: groupingRemoveZone(names),
    AggregationItem: groupingAggregationItem(names),
    AggregationRemove: ({ label, onRemove, ...attrs }) =>
      kit.button(
        {
          ...attrs,
          type: "button",
          class: names().groupingAggregationRemove,
          "aria-label": label,
          onClick: onRemove,
        },
        "×",
        true
      ),
    AggregationPicker: ({ label, options, onToggle, disabled, ...attrs }) =>
      h(
        "fieldset",
        { ...attrs, class: names().groupingAggregationAdd, disabled },
        [
          h("legend", label),
          ...options.map((option) =>
            kit.checkbox(
              {
                key: option.value,
                disabled,
                "data-adapttable-part": "grouping-aggregation-option",
              },
              {
                label: option.label,
                checked: option.checked,
                onChange: (checked) => {
                  onToggle(option.value, checked);
                },
              }
            )
          ),
        ]
      ),
    AggregationRestore: ({ label, disabled, onRestore, ...attrs }) =>
      kit.button(
        {
          ...attrs,
          type: "button",
          class: names().groupingAggregationsRestore,
          disabled,
          onClick: onRestore,
        },
        label,
        false
      ),
  };
}
