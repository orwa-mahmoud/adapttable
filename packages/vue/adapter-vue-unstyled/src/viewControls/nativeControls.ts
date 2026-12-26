import {
  type DensityChooserSlots,
  elementRef,
  type SavedViewsMenuSlots,
  type SavedViewsPanelSlots,
  savedViewsPanelSlots,
  type ViewControlButtonProps,
} from "@adapttable/vue/adapter";
import { h, mergeProps, type VNode } from "vue";

import { NativeColumnMenuPanel } from "../columns/NativeColumnMenuPanel";
import type { DataTableClassNames } from "../types";

/** The binding's attrs include the actual semantic target and focus refs. */
export function nativeViewButton({
  attrs,
  label,
}: ViewControlButtonProps): VNode {
  return h("button", attrs, label);
}

export const nativeDensityControl: DensityChooserSlots["Control"] = (control) =>
  h(
    "select",
    mergeProps(control.attrs, {
      value: control.value,
      onChange: (event: Event): void => {
        const target = event.currentTarget;
        if (!(target instanceof HTMLSelectElement)) return;
        const value = target.value;
        if (value === "comfortable" || value === "compact")
          control.onChange(value);
        // The next Vue render applies accepted state. An unchanged controlled
        // prop must also restore the DOM after a host rejects the request.
        target.value = control.value;
      },
    }),
    control.options.map(({ value, label }) =>
      h(
        "option",
        { key: value, value, selected: value === control.value },
        label
      )
    )
  );

/** Inline native popovers stay inside the real fullscreen table root. */
export const nativeSavedViewsMenuSlots: SavedViewsMenuSlots = {
  Trigger: nativeViewButton,
  Button: nativeViewButton,
  Input: ({ attrs, value, onChange }) =>
    h(
      "input",
      mergeProps(attrs, {
        value,
        onInput: (event: Event): void => {
          const target = event.currentTarget;
          if (target instanceof HTMLInputElement) onChange(target.value);
        },
      })
    ),
  Panel: (control) => h(NativeColumnMenuPanel, { control }),
};

/** All management controls come from the binding's ordered neutral contract. */
export function nativeSavedViewsPanelSlots(
  names: () => DataTableClassNames
): SavedViewsPanelSlots {
  return savedViewsPanelSlots(names, {
    surface: (attrs, children) => h("section", attrs, children()),
    button: ({ key, text, attrs, children }) =>
      h("button", { key, type: "button", title: text, ...attrs }, children),
    badge: ({ part, label }) =>
      h("span", { "data-adapttable-part": part }, label),
    input: ({ attrs, value, onChange, ref }) =>
      nativeSavedViewsMenuSlots.Input({
        attrs: { ...attrs, ref: elementRef(ref) },
        value,
        onChange,
      }),
  });
}
