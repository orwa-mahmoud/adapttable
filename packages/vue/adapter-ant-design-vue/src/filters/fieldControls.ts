import type {
  DataTableClassNames,
  FilterFieldSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import AntdCheckbox from "../controls/AntdCheckbox.vue";
import AntdSelect from "../controls/AntdSelect.vue";
import type { PopupLayer } from "../controls/popupContainer";
import { antdValueField } from "../controls/valueField";

/**
 * The kit's controls in a filter's field.
 *
 * @param names - The host's class names.
 * @param layer - Where a list and a calendar open: the panel scrolls, and would
 *   cut them off at its edge.
 */
export function antdFilterControls(
  names: () => DataTableClassNames,
  layer: () => PopupLayer
): FilterFieldSlots {
  return {
    Input: (control) =>
      antdValueField(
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
      h(AntdSelect, {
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
      h(AntdCheckbox, {
        ...control.attrs,
        checked: control.checked,
        label: control.label,
        labelVisible: true,
        class: names().filterCheckbox,
        onChange: control.onChange,
      }),
  };
}
