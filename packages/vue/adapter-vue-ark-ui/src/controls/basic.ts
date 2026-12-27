import type { Attrs } from "@adapttable/vue";
import { isDangerColor } from "@adapttable/vue/adapter";
import { FieldInput } from "@ark-ui/vue";
import { ark } from "@ark-ui/vue/factory";
import { mergeProps, type VNodeChild } from "vue";

import { arkTarget } from "./target";

/** Ark UI has no Button component; its element factory keeps real button semantics. */
export function arkButton(attrs: Attrs, children: VNodeChild) {
  return arkTarget(
    ark.button,
    mergeProps(
      {
        type: "button",
        class: "adapttable-ark-ui-button",
        "data-danger": isDangerColor(String(attrs["data-color"]))
          ? ""
          : undefined,
      },
      attrs
    ),
    { default: () => children }
  );
}

export interface ArkInputControl {
  readonly attrs: Attrs;
  readonly value: string;
  readonly type?: string;
  readonly onChange: (value: string) => void;
}

/** Ark's field input, controlled by the host's value. */
export function arkInput(control: ArkInputControl) {
  return arkTarget(
    FieldInput,
    mergeProps(control.attrs, {
      type: control.type ?? "text",
      class: "adapttable-ark-ui-input",
      modelValue: control.value,
      onInput: (event: Event) => {
        const input = event.currentTarget;
        if (!(input instanceof HTMLInputElement)) return;
        control.onChange(input.value);
        // Reset the native draft when the controlled host rejects the request.
        input.value = control.value;
      },
    })
  );
}
