import type { Attrs } from "@adapttable/vue";
import { createKitButton, isDangerColor } from "@adapttable/vue/adapter";
import { BButton } from "bootstrap-vue-next";
import { h } from "vue";

/**
 * Bootstrap's button variant: `primary` for the tone, the outlined `danger`
 * for a destructive action, a borderless `link` when quiet, and the outlined
 * secondary button everywhere else.
 */
function buttonVariant(
  attrs: Attrs
): "primary" | "link" | "outline-danger" | "outline-secondary" {
  if (attrs.tone === "primary" || attrs["aria-current"] === "page") {
    return "primary";
  }
  if (isDangerColor(String(attrs["data-color"]))) return "outline-danger";
  return attrs.text === true ? "link" : "outline-secondary";
}

/**
 * BootstrapVue Next draws a native button; one setup scope owns its DOM ref.
 */
export const bvnButton = /* @__PURE__ */ createKitButton(
  "BvnButton",
  ({ attrs, nativeAttrs, type, control, content }) =>
    h(
      BButton,
      {
        ...nativeAttrs,
        type,
        variant: buttonVariant(attrs),
        size: "sm",
        ref: control,
      },
      { default: content }
    )
);
