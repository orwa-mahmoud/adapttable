import { fieldOnDemand } from "@adapttable/vue/adapter";
import { h } from "vue";

import AntdInput from "./AntdInput.vue";

/**
 * Ant Design Vue's date input, loaded with its calendar when the first date
 * field is drawn. Until then the field is the kit's input for a date.
 */
export const AntdDateField = /* @__PURE__ */ fieldOnDemand<{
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
  name: "AntdDateField",
  props: [
    "value",
    "disabled",
    "teleported",
    "appendTo",
    "inputRef",
    "onChange",
    "onOpenChange",
  ],
  load: () => import("./AntdDateInput").then((part) => part.AntdDateInput),
  native: ({ value, disabled, inputRef, onChange }, attrs) =>
    h(AntdInput, {
      ...attrs,
      type: "date",
      value,
      disabled,
      inputRef,
      onChange,
    }),
});
