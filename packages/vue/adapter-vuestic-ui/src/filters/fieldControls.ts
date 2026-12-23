import type {
  DataTableClassNames,
  FilterFieldSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { vuesticValueField } from "../controls/valueField";
import VuesticCheckbox from "../controls/VuesticCheckbox.vue";
import VuesticSelect from "../controls/VuesticSelect.vue";

export function vuesticFilterControls(
  names: () => DataTableClassNames
): FilterFieldSlots {
  return {
    Input: (control) =>
      vuesticValueField({
        ...control.attrs,
        value: control.value,
        type: control.type,
        class: names().filterInput,
        onChange: control.onChange,
      }),
    Select: (control) =>
      h(VuesticSelect, {
        ...control.attrs,
        value: control.value,
        options: control.options,
        class:
          control.attrs["data-adapttable-part"] === "filter-operator"
            ? names().filterOperator
            : names().filterSelect,
        onChange: control.onChange,
      }),
    Checkbox: (control) =>
      h(VuesticCheckbox, {
        ...control.attrs,
        checked: control.checked,
        label: control.label,
        labelVisible: true,
        class: names().filterCheckbox,
        onChange: control.onChange,
      }),
  };
}
