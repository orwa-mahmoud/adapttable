import { h, type VNodeChild } from "vue";

import type { Attrs } from "../attrs";
import type { PivotPanelSlots } from "./pivot";

/** One select of the pivot panel, for the kit to draw. @public */
export interface PivotSelect {
  /** The select's name. */
  readonly label: string;
  /** Whether nothing is left to choose. */
  readonly disabled: boolean;
  /** The chosen value, empty where a choice adds a field. */
  readonly value: string;
  /** What can be chosen. */
  readonly options: readonly {
    readonly value: string;
    readonly label: string;
  }[];
  /** Takes the choice. */
  readonly onChange: (value: string) => void;
}

/**
 * The pivot panel's zones, fields and choices around a kit's own button and
 * select. The kit draws every control; its stylesheet lays the panel out.
 *
 * @param button - Draws one of the kit's buttons.
 * @param select - Draws the kit's select.
 * @param surfaceClass - The kit's class for the panel.
 * @returns The panel's slots.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function pivotSlots(
  button: (attrs: Attrs, label: string) => VNodeChild,
  select: (control: PivotSelect) => VNodeChild,
  surfaceClass: string
): PivotPanelSlots {
  return {
    Surface: ({ children, className, ...attrs }) =>
      h("div", { ...attrs, class: [surfaceClass, className] }, [children]),
    Zone: ({ children, label, zone, ...attrs }) =>
      h("fieldset", { ...attrs, "data-zone": zone }, [
        h("legend", label),
        children,
      ]),
    Field: ({
      label,
      aggregation,
      onMoveUp,
      onMoveDown,
      onRemove,
      moveUpLabel,
      moveDownLabel,
      removeLabel,
      ...attrs
    }) => {
      const act = (text: string, onClick: (() => void) | undefined) =>
        button(
          {
            type: "button",
            disabled: !onClick,
            "aria-label": `${text}: ${label}`,
            onClick,
          },
          text
        );
      return h("div", attrs, [
        h("span", label),
        aggregation,
        act(moveUpLabel, onMoveUp),
        act(moveDownLabel, onMoveDown),
        act(removeLabel, onRemove),
      ]);
    },
    Add: ({ label, options, onAdd }) =>
      select({
        label,
        disabled: options.length === 0,
        value: "",
        options: [
          { value: "", label },
          ...options.map((item) => ({ value: item.key, label: item.label })),
        ],
        onChange: (value) => {
          if (value) onAdd(value);
        },
      }),
    Agg: ({ label, value, options, optionLabels, onChange }) =>
      select({
        label,
        disabled: false,
        value,
        options: options.map((item) => ({
          value: item,
          label: optionLabels[item],
        })),
        onChange: (next) => {
          const option = options.find((item) => item === next);
          if (option) onChange(option);
        },
      }),
  };
}
