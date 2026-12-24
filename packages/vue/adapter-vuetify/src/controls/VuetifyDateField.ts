import { fieldOnDemand } from "@adapttable/vue/adapter";
import { h } from "vue";

import VuetifyInput from "./VuetifyInput.vue";

/**
 * Vuetify's date field, loaded with its calendar when the first date field is
 * drawn. Until then the field is the kit's input for a date.
 */
export const VuetifyDateField = /* @__PURE__ */ fieldOnDemand<{
  readonly attrs: Readonly<Record<string, unknown>>;
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** A class for the native field, beside the one the wrapper takes. */
  readonly inputClass?: string;
  /** A cell editor's own keys and blur. */
  readonly editor?: {
    readonly onBlur: () => void;
    readonly onKeyDown: (event: KeyboardEvent) => void;
  };
}>({
  name: "VuetifyDateField",
  props: ["attrs", "value", "onChange", "inputClass", "editor"],
  load: () => import("./VuetifyDateInput.vue").then((part) => part.default),
  native: ({ attrs, value, onChange, inputClass, editor }) =>
    h(VuetifyInput, {
      attrs: editor
        ? { ...attrs, onBlur: editor.onBlur, onKeydown: editor.onKeyDown }
        : attrs,
      type: "date",
      value,
      onChange,
      inputClass,
    }),
});
