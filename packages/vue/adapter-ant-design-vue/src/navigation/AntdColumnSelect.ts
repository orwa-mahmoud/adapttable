import {
  ColumnSelectCheckboxChrome,
  type ColumnSelectCheckboxChromeProps,
} from "@adapttable/vue/adapter";
import { defineComponent, h } from "vue";

import AntdCheckbox from "../controls/AntdCheckbox.vue";

export const AntdColumnSelect = defineComponent(
  (props: Omit<ColumnSelectCheckboxChromeProps, "slots">) => () =>
    ColumnSelectCheckboxChrome({
      ...props,
      slots: {
        Checkbox: (control) =>
          h(AntdCheckbox, {
            checked: control.checked,
            label: control.label,
            onChange: control.onToggle,
          }),
      },
    }),
  {
    name: "AntdColumnSelect",
    props: ["label", "checked", "onToggle", "className"],
  }
);
