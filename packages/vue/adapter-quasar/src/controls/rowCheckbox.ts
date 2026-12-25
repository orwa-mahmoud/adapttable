import type { SelectionCheckboxControl } from "@adapttable/vue/adapter";
import { h, type VNode } from "vue";

import QuasarCheckbox from "./QuasarCheckbox.vue";

/** The checkbox of a row, a card and the header. */
export function quasarRowCheckbox(control: SelectionCheckboxControl): VNode {
  return h(QuasarCheckbox, {
    control: { ...control, onChange: control.onToggle },
  });
}
