import type { ActiveFilterChipsSlotProps } from "@adapttable/core/binding";
import { h, type VNodeChild } from "vue";

import type { Attrs } from "../attrs";
import { keepFocusNear } from "../keepFocusNear";

export interface FilterChipsClassNames {
  readonly chips?: string;
  readonly chip?: string;
  readonly chipRemove?: string;
}
export interface FilterChipButtonProps {
  readonly attrs: Attrs;
  readonly label: string;
}
/** One active filter, for a kit's own chip component. */
export interface FilterChipProps {
  /** The filter, as the chip reads. */
  readonly label: string;
  /** The chip's remove control: its attributes and its accessible name. */
  readonly remove: FilterChipButtonProps;
}
export interface FilterChipsSlots {
  readonly Remove: (props: FilterChipButtonProps) => VNodeChild;
  readonly Clear: (props: FilterChipButtonProps) => VNodeChild;
  /**
   * The kit's own chip, drawn inside the list item in place of the label and
   * the `Remove` control. Without it the item holds the label as text beside
   * `Remove`.
   */
  readonly Chip?: (props: FilterChipProps) => VNodeChild;
}
/** The binding owns the list; adapters supply every remove/clear control. */
export function FilterChipsChrome(
  props: ActiveFilterChipsSlotProps & {
    readonly slots: FilterChipsSlots;
    readonly classNames?: FilterChipsClassNames;
  }
): VNodeChild {
  if (!props.chips.length) return null;
  for (const name of ["Remove", "Clear"] as const)
    if (typeof props.slots[name] !== "function")
      throw new Error(
        `AdaptTable: FilterChipsChrome requires the ${name} control slot.`
      );
  const names = props.classNames ?? {};
  return h(
    "ul",
    {
      "data-adapttable-part": "chips",
      "aria-label": props.labels.filters,
      class: names.chips,
    },
    [
      ...props.chips.map((chip) => {
        const remove: FilterChipButtonProps = {
          label: props.labels.removeFilter(chip.label),
          attrs: {
            type: "button",
            "aria-label": props.labels.removeFilter(chip.label),
            "data-adapttable-part": "chip-remove",
            class: names.chipRemove,
            onClick: () => {
              keepFocusNear("chip", "chips");
              chip.onRemove();
            },
          },
        };
        return h(
          "li",
          {
            key: chip.key,
            "data-adapttable-part": "chip",
            class: names.chip,
          },
          props.slots.Chip
            ? [props.slots.Chip({ label: chip.label, remove })]
            : [chip.label, props.slots.Remove(remove)]
        );
      }),
      h("li", { "data-adapttable-part": "chip", class: names.chip }, [
        props.slots.Clear({
          label: props.labels.clearAll,
          attrs: {
            type: "button",
            "data-adapttable-part": "chip-remove",
            class: names.chipRemove,
            onClick: () => {
              keepFocusNear("chip", "chips");
              props.onClearAll();
            },
          },
        }),
      ]),
    ]
  );
}
export type { ActiveFilterChipsSlotProps } from "@adapttable/core/binding";
