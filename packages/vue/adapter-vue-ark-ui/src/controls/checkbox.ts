import type { Attrs } from "@adapttable/vue";
import {
  type SelectionCheckboxControl,
  type SelectionCheckboxDrawProps,
  selectionCheckboxInputAttrs,
} from "@adapttable/vue/adapter";
import {
  CheckboxControl,
  CheckboxHiddenInput,
  CheckboxIndicator,
  CheckboxLabel,
  CheckboxRoot,
} from "@ark-ui/vue";
import { h, mergeProps, type VNodeChild } from "vue";

import { arkTarget } from "./target";

export interface ArkCheckboxControl {
  readonly attrs: Attrs;
  readonly checked: boolean;
  readonly indeterminate?: boolean;
  readonly onChange: (checked: boolean) => void;
  /** Attributes of the label Ark draws around the input. */
  readonly root?: Attrs;
  /** Visible text beside the box; Ark's label part owns it. */
  readonly label?: () => VNodeChild;
}

/**
 * Ark hides the real input beside the box. Stretching it over the box keeps
 * it invisible and makes the control itself the pointer target.
 */
const INPUT_OVER_CONTROL = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  margin: 0,
  opacity: 0,
  clip: "auto",
  clipPath: "none",
  overflow: "visible",
  whiteSpace: "normal",
  cursor: "inherit",
} as const;

/**
 * Ark's checkbox is a label around a real checkbox input. The input carries
 * the name, the part and the ref; the label carries the class and the paint.
 */
export function arkCheckbox(control: ArkCheckboxControl) {
  const attrs = { ...selectionCheckboxInputAttrs(control.attrs) };
  const disabled = attrs.disabled === true;
  const key = attrs.key;
  const className = attrs.class;
  delete attrs.disabled;
  delete attrs.key;
  delete attrs.class;
  const state = control.indeterminate ? "indeterminate" : control.checked;
  return h(
    CheckboxRoot,
    mergeProps(
      { class: ["adapttable-ark-ui-checkbox", className] },
      control.root ?? {},
      {
        key:
          typeof key === "string" || typeof key === "number" ? key : undefined,
        checked: state,
        disabled,
        onCheckedChange: (details: { checked: boolean | "indeterminate" }) =>
          control.onChange(details.checked === true),
      }
    ),
    {
      default: () => [
        arkTarget(CheckboxHiddenInput, {
          ...attrs,
          // Ark marks a mixed box through the input's `indeterminate`
          // property, which server HTML cannot carry; the attribute speaks
          // the mixed state before hydration too.
          "aria-checked": control.indeterminate === true ? "mixed" : undefined,
          style: INPUT_OVER_CONTROL,
        }),
        h(
          CheckboxControl,
          { class: "adapttable-ark-ui-checkbox-control" },
          {
            default: () =>
              // The mark is drawn by the stylesheet, so the label's text
              // stays the visible text alone.
              h(CheckboxIndicator, {
                class: "adapttable-ark-ui-checkbox-indicator",
                indeterminate: control.indeterminate === true,
              }),
          }
        ),
        control.label
          ? h(
              CheckboxLabel,
              { class: "adapttable-ark-ui-checkbox-text" },
              { default: control.label }
            )
          : null,
      ],
    }
  );
}

/** One Ark change event requests one binding toggle, even if rejected. */
export function arkSelectionCheckbox(
  control: SelectionCheckboxControl,
  root?: Attrs
) {
  return arkCheckbox({
    ...control,
    onChange: control.onToggle,
    root,
  });
}

/**
 * The checkbox of a row, a card and the header. Ark's checkbox is its own
 * label, so a card's touch target is that label.
 */
export function arkRowCheckbox({
  mobile,
  ...control
}: SelectionCheckboxDrawProps) {
  return arkSelectionCheckbox(
    control,
    mobile ? { class: "adapttable-ark-ui-checkbox-touch" } : undefined
  );
}
