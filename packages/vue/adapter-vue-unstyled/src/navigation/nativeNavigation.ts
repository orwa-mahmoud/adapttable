import {
  ColumnSelectCheckboxChrome,
  type ColumnSelectCheckboxChromeProps,
  createKitFillHandle,
  createKitStatusBar,
  elementRef,
  FindBarChrome,
  type FindBarProps,
  statusTextSlots,
} from "@adapttable/vue/adapter";
import { defineComponent, h } from "vue";

import { useClassNames } from "../classNamesContext";
export const NativeFindBar = defineComponent(
  (props: FindBarProps) => {
    const names = useClassNames();
    return () =>
      FindBarChrome({
        ...props,
        slots: {
          Search: (control) =>
            h("input", {
              type: "search",
              value: control.value,
              "aria-label": control.label,
              placeholder: control.placeholder,
              class: names.value.findInput,
              "data-adapttable-part": "find-input",
              ref: elementRef<HTMLElement>(control.focusRef),
              onInput: (event: Event) => {
                if (event.currentTarget instanceof HTMLInputElement)
                  control.onChange(event.currentTarget.value);
              },
              onKeydown: control.onKeyDown,
            }),
          Button: (control) =>
            h(
              "button",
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
    props: ["find", "labels", "className"],
  }
);
export const NativeColumnSelect = defineComponent(
  (props: Omit<ColumnSelectCheckboxChromeProps, "slots">) => () =>
    ColumnSelectCheckboxChrome({
      ...props,
      slots: {
        Checkbox: (control) =>
          h("input", {
            type: "checkbox",
            checked: control.checked,
            "aria-label": control.label,
            onChange: (event: Event) => {
              control.onToggle();
              if (event.currentTarget instanceof HTMLInputElement)
                event.currentTarget.checked = control.checked;
            },
          }),
      },
    }),
  {
    props: ["label", "checked", "onToggle", "className"],
  }
);
export const NativeFillHandle = /* @__PURE__ */ createKitFillHandle(
  "NativeFillHandle",
  {
    borderRadius: "1px",
    background: "var(--adapttable-fill-handle, currentColor)",
  }
);
export const NativeStatusBar = /* @__PURE__ */ createKitStatusBar(
  "NativeStatusBar",
  () => {
    const names = useClassNames();
    return statusTextSlots(
      () => names.value,
      (attrs, content) => h("span", attrs, content),
      {
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "4px 16px",
        fontVariantNumeric: "tabular-nums",
      }
    );
  }
);
