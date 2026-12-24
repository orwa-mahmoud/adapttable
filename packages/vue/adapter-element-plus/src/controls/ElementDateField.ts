import { fieldOnDemand } from "@adapttable/vue/adapter";
import { h } from "vue";

import ElementInput from "./ElementInput.vue";

/**
 * Element Plus's date input, loaded with its calendar when the first date
 * field is drawn. Until then the field is the kit's input for a date.
 */
export const ElementDateField = /* @__PURE__ */ fieldOnDemand<{
  readonly value: string;
  readonly disabled?: boolean;
  readonly teleported?: boolean;
  readonly appendTo?: HTMLElement | string;
  readonly inputRef?: (
    element: HTMLInputElement | HTMLTextAreaElement | null
  ) => void;
  readonly onChange?: (value: string) => void;
  readonly onOpenChange?: (open: boolean) => void;
}>({
  name: "ElementDateField",
  props: [
    "value",
    "disabled",
    "teleported",
    "appendTo",
    "inputRef",
    "onChange",
    "onOpenChange",
  ],
  load: () =>
    import("./ElementDateInput").then((part) => part.ElementDateInput),
  native: ({ value, disabled, inputRef, onChange }, attrs) =>
    h(ElementInput, {
      ...attrs,
      type: "date",
      value,
      disabled,
      inputRef,
      onChange,
    }),
});
