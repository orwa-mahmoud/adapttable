import type { FilterFieldSlots } from "@adapttable/vue/adapter";
import { h } from "vue";

import { VuetifyDateField } from "../controls/VuetifyDateField";
import type { DataTableClassNames } from "../types";
import { filterControls } from "./filterControls";

/**
 * The filter controls with Vuetify's date field for a date value. Only the
 * fields that can hold a date draw with these, so a table with no date
 * filter never loads the calendar.
 */
export function dateFilterControls(
  names: () => DataTableClassNames
): FilterFieldSlots {
  const controls = filterControls(names);
  return {
    ...controls,
    Input: (control) =>
      control.type === "date"
        ? h(VuetifyDateField, {
            attrs: { ...control.attrs, class: names().filterInput },
            value: control.value,
            onChange: control.onChange,
          })
        : controls.Input(control),
  };
}
