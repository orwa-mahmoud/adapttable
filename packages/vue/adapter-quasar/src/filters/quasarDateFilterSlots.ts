import type {
  DataTableClassNames,
  FilterFieldSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { QuasarDateField } from "../controls/QuasarDateField";
import { createQuasarFilterSlots } from "./quasarFilterSlots";

/**
 * The filter controls with Quasar's date field for a date value. Only the
 * fields that can hold a date draw with these, so a table with no date
 * filter never loads the calendar.
 */
export function createQuasarDateFilterSlots(
  names: () => DataTableClassNames
): FilterFieldSlots {
  const controls = createQuasarFilterSlots(names);
  return {
    ...controls,
    Input: (control) =>
      control.type === "date"
        ? h(QuasarDateField, { control, className: names().filterInput })
        : controls.Input(control),
  };
}
