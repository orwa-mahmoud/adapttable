import type { ColumnMenuSlots } from "@adapttable/vue/adapter";
import { defineComponent, h, inject, type PropType } from "vue";

import VuesticSelect from "../controls/VuesticSelect.vue";
import { handledInside } from "../overlays/escape";
import { columnMenuContainer } from "./panelContext";

type ChoiceControl = Parameters<ColumnMenuSlots["Choice"]>[0];
function isKeyboardHandler(
  value: unknown
): value is (event: KeyboardEvent) => void {
  return typeof value === "function";
}
export const VuesticColumnChoice = defineComponent(
  (props: { readonly control: ChoiceControl }) => {
    const container = inject(columnMenuContainer, undefined);
    const escape = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        event.key === "Escape" &&
        !handledInside(event) &&
        !event.isComposing &&
        target instanceof Element &&
        target.getAttribute("role") === "combobox" &&
        target.getAttribute("aria-expanded") !== "true"
      ) {
        const handler = props.control.attrs.onKeydown;
        if (isKeyboardHandler(handler)) handler(event);
      }
    };
    return () =>
      h(VuesticSelect, {
        ...props.control.attrs,
        value: props.control.value,
        options: props.control.options,
        teleported: container?.value != null,
        appendTo: container?.value ?? undefined,
        onChange: props.control.onChange,
        onKeydownCapture: escape,
      });
  },
  {
    name: "VuesticColumnChoice",
    props: {
      control: { type: Object as PropType<ChoiceControl> },
    },
  }
);
