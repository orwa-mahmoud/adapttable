import { fieldOnDemand } from "@adapttable/vue/adapter";
import { h } from "vue";

import VuesticInput from "./VuesticInput.vue";

/**
 * Vuestic UI's date input, loaded with its calendar when the first date
 * field is drawn. Until then the field is the kit's input for a date.
 */
export const VuesticDateField = /* @__PURE__ */ fieldOnDemand<{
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
  name: "VuesticDateField",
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
    import("./VuesticDateInput").then((part) => part.VuesticDateInput),
  native: ({ value, disabled, inputRef, onChange }, attrs) =>
    h(VuesticInput, {
      ...attrs,
      type: "date",
      value,
      disabled,
      inputRef,
      onChange,
    }),
});
