/** Buttons that open and close a part of the table. */
import { h } from "vue";

import NuxtButton from "./NuxtButton.vue";

/** A button that shows one sign; its name comes with its attributes. */
export function glyphButton(attrs: Record<string, unknown>, glyph: string) {
  return h(NuxtButton, { attrs }, () =>
    h("span", { "aria-hidden": "true" }, glyph)
  );
}
/** A button that opens and closes something, by its sign. */
export const disclosureButton = (
  attrs: Record<string, unknown>,
  expanded: boolean
) => glyphButton(attrs, expanded ? "−" : "+");
