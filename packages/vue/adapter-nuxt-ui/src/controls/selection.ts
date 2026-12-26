import {
  type SelectionCheckboxControl,
  type SelectionCheckboxDrawProps,
  selectionCheckboxInputAttrs,
  touchTarget,
} from "@adapttable/vue/adapter";
import { h, normalizeClass, type VNode } from "vue";

import NuxtCheckbox from "./NuxtCheckbox.vue";

/** The model owns selection; each Nuxt model update requests exactly one toggle. */
export function nuxtSelection(control: SelectionCheckboxControl): VNode {
  const { class: className, ...attrs } = selectionCheckboxInputAttrs(
    control.attrs
  );
  return h(NuxtCheckbox, {
    control: {
      attrs,
      checked: control.indeterminate ? "indeterminate" : control.checked,
      onChange: control.onToggle,
    },
    className: normalizeClass(className),
  });
}

/** The checkbox of a row, a card and the header; a card's takes a fingertip. */
export function nuxtRowCheckbox(props: SelectionCheckboxDrawProps): VNode {
  const box = nuxtSelection(props);
  return props.mobile ? touchTarget(box) : box;
}
