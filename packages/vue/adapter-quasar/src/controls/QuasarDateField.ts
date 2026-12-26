import { fieldOnDemand } from "@adapttable/vue/adapter";
import { h } from "vue";

import QuasarInput from "./QuasarInput.vue";
import type { QuasarInputControl } from "./types";

/**
 * Quasar's date field, loaded with its calendar when the first date field is
 * drawn. Until then the field is the kit's input for a date.
 */
export const QuasarDateField = /* @__PURE__ */ fieldOnDemand<{
  readonly control: QuasarInputControl;
  readonly className?: string;
  /** Told when the calendar opens and closes, so an editor can hold its keys. */
  readonly onPopup?: (open: boolean) => void;
}>({
  name: "QuasarDateField",
  props: ["control", "className", "onPopup"],
  load: () => import("./QuasarDateInput.vue").then((part) => part.default),
  native: ({ control, className }) =>
    h(QuasarInput, { control: { ...control, type: "date" }, className }),
});
