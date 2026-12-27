import { FindBarChrome, type FindBarProps } from "@adapttable/vue/adapter";
import { defineComponent, h } from "vue";

import { useClassNames } from "../classNamesContext";
import { vuesticButton } from "../controls/button";
import VuesticInput from "../controls/VuesticInput.vue";

export const VuesticFindBar = defineComponent(
  (props: FindBarProps) => {
    const names = useClassNames();
    return () =>
      FindBarChrome({
        ...props,
        slots: {
          Search: (control) =>
            h(VuesticInput, {
              type: "search",
              value: control.value,
              "aria-label": control.label,
              placeholder: control.placeholder,
              class: [
                "adapttable-vuestic-ui-find-input",
                names.value.findInput,
              ],
              "data-adapttable-part": "find-input",
              inputRef: control.focusRef,
              onChange: control.onChange,
              onKeydown: control.onKeyDown,
            }),
          Button: (control) =>
            vuesticButton(
              {
                type: "button",
                "aria-label": control.label,
                "data-adapttable-part": control.part,
                class: names.value.findButton,
                disabled: control.disabled,
                onClick: control.onClick,
              },
              control.label
            ),
        },
      });
  },
  {
    name: "VuesticFindBar",
    props: ["find", "labels", "className"],
  }
);
