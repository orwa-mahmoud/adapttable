import {
  type FilterCheckboxProps,
  type FilterInputProps,
  type FilterSelectProps,
} from "@adapttable/vue/adapter";

import { arkInput } from "./basic";
import { arkCheckbox } from "./checkbox";
import { arkSelect } from "./select";

interface FilterClassNames {
  readonly filterInput?: string;
  readonly filterSelect?: string;
  readonly filterOperator?: string;
  readonly filterCheckbox?: string;
}

/** Ark's checkbox label owns the styling part and the visible text. */
export function arkFilterControls(names: () => FilterClassNames) {
  return {
    Input: (control: FilterInputProps) =>
      arkInput({
        ...control,
        attrs: { ...control.attrs, class: names().filterInput },
      }),
    Select: (control: FilterSelectProps) =>
      arkSelect({
        ...control,
        attrs: {
          ...control.attrs,
          class:
            control.attrs["data-adapttable-part"] === "filter-operator"
              ? names().filterOperator
              : names().filterSelect,
        },
      }),
    Checkbox: (control: FilterCheckboxProps) => {
      const { "data-adapttable-part": part, ...attrs } = control.attrs;
      return arkCheckbox({
        ...control,
        attrs,
        root: {
          "data-adapttable-part": part,
          class: ["adapttable-ark-ui-checkbox-label", names().filterCheckbox],
        },
        label: () => control.label,
      });
    },
  };
}
