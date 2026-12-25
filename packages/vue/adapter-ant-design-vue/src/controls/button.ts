import type { Attrs } from "@adapttable/vue";
import { createKitButton, isDangerColor } from "@adapttable/vue/adapter";
import { Button } from "ant-design-vue";
import { h } from "vue";

/** Ant Design Vue's button type: `primary` for the tone and
 * the current page, `text` when quiet. */
function buttonType(attrs: Attrs): "primary" | "text" | undefined {
  if (attrs.tone === "primary" || attrs["aria-current"] === "page") {
    return "primary";
  }
  return attrs.text === true ? "text" : undefined;
}

/**
 * Ant Design Vue retains its native button; one setup scope owns its DOM ref.
 */
export const antdButton = /* @__PURE__ */ createKitButton(
  "AntdButton",
  ({ attrs, nativeAttrs, type, control, content }) =>
    h(
      Button,
      {
        ...nativeAttrs,
        htmlType: type,
        type: buttonType(attrs),
        danger: isDangerColor(String(attrs["data-color"])),
        ref: control,
      },
      { default: content }
    )
);
