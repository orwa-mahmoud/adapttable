import type {
  DataTableClassNames,
  FilterFieldSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import ElementCheckbox from "../controls/ElementCheckbox.vue";
import ElementSelect from "../controls/ElementSelect.vue";
import type { PopupLayer } from "../controls/teleported";
import { elementValueField } from "../controls/valueField";

/**
 * The kit's controls in a filter's field.
 *
 * @param names - The host's class names.
 * @param layer - Where a list and a calendar open: the panel scrolls, and would
 *   cut them off at its edge.
 */
export function elementFilterControls(
  names: () => DataTableClassNames,
  layer: () => PopupLayer
): FilterFieldSlots {
  return {
    Input: (control) =>
      elementValueField(
        {
          ...control.attrs,
          value: control.value,
          type: control.type,
          class: names().filterInput,
          onChange: control.onChange,
        },
        layer()
      ),
    Select: (control) =>
      h(ElementSelect, {
        ...control.attrs,
        value: control.value,
        options: control.options,
        class:
          control.attrs["data-adapttable-part"] === "filter-operator"
            ? names().filterOperator
            : names().filterSelect,
        onChange: control.onChange,
        ...layer(),
      }),
    Checkbox: (control) =>
      h(ElementCheckbox, {
        ...control.attrs,
        checked: control.checked,
        label: control.label,
        labelVisible: true,
        class: names().filterCheckbox,
        onChange: control.onChange,
      }),
  };
}
