import {
  ColumnSelectCheckboxChrome,
  type ColumnSelectCheckboxChromeProps,
} from "@adapttable/vue/adapter";
import { defineComponent, h } from "vue";

import VuesticCheckbox from "../controls/VuesticCheckbox.vue";

export const VuesticColumnSelect = defineComponent(
  (props: Omit<ColumnSelectCheckboxChromeProps, "slots">) => () =>
    ColumnSelectCheckboxChrome({
      ...props,
      slots: {
        Checkbox: (control) =>
          h(VuesticCheckbox, {
            checked: control.checked,
            label: control.label,
            onChange: control.onToggle,
          }),
      },
    }),
  {
    name: "VuesticColumnSelect",
    props: ["label", "checked", "onToggle", "className"],
  }
);
