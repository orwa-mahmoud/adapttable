import {
  type SelectionCheckboxControl,
  selectionCheckboxInputAttrs,
} from "@adapttable/vue/adapter";
import { h, type VNode } from "vue";

import { isElementRef } from "./ref";
import VuesticCheckbox from "./VuesticCheckbox.vue";

/** Parts/classes belong to the checkbox's label host; focus belongs to its input. */
export function vuesticSelectionCheckbox(
  control: SelectionCheckboxControl
): VNode {
  const {
    ref,
    "aria-label": label,
    ...attrs
  } = selectionCheckboxInputAttrs(control.attrs);
  return h(VuesticCheckbox, {
    ...attrs,
    label: typeof label === "string" ? label : "",
    checked: control.checked,
    indeterminate: control.indeterminate,
    inputRef: isElementRef(ref) ? ref : undefined,
    onChange: control.onToggle,
  });
}
