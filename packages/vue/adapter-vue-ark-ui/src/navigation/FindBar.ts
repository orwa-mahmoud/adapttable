import {
  FindBarChrome,
  type FindBarChromeProps,
  type FindBarSlots,
} from "@adapttable/vue/adapter";
import { defineComponent } from "vue";

import { useArkClasses } from "../context";
import { arkButton, arkInput } from "../controls/basic";

export const ArkFindBar = defineComponent(
  (props: Omit<FindBarChromeProps, "slots">) => {
    const names = useArkClasses();
    const slots: FindBarSlots = {
      Search: (control) =>
        arkInput({
          value: control.value,
          type: "search",
          onChange: control.onChange,
          attrs: {
            "aria-label": control.label,
            placeholder: control.placeholder,
            "data-adapttable-part": "find-input",
            class: names.value.findInput,
            ref: control.focusRef,
            onKeydown: control.onKeyDown,
          },
        }),
      Button: (control) =>
        arkButton(
          {
            "aria-label": control.label,
            "data-adapttable-part": control.part,
            disabled: control.disabled,
            onClick: control.onClick,
            class: names.value.findButton,
          },
          control.label
        ),
    };
    return () => FindBarChrome({ ...props, slots });
  },
  {
    name: "ArkFindBar",
    props: ["find", "labels", "className"],
  }
);
