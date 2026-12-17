import {
  type SelectionCheckboxControl,
  selectionCheckboxInputAttrs,
} from "@adapttable/vue/adapter";
import { h, type VNode } from "vue";

import BvnCheckbox from "./BvnCheckbox.vue";
import { isElementRef } from "./ref";

/** The part, its class name and focus belong to the input; its label sits beside it. */
export function bvnSelectionCheckbox(control: SelectionCheckboxControl): VNode {
  const {
    ref,
    "aria-label": label,
    ...attrs
  } = selectionCheckboxInputAttrs(control.attrs);
  return h(BvnCheckbox, {
    ...attrs,
    label: typeof label === "string" ? label : "",
    checked: control.checked,
    indeterminate: control.indeterminate,
    inputRef: isElementRef(ref) ? ref : undefined,
    onChange: control.onToggle,
  });
}
