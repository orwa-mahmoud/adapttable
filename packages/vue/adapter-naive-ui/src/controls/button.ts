import type { Attrs } from "@adapttable/vue";
import { isDangerColor } from "@adapttable/vue/adapter";
import { type ButtonProps, NButton } from "naive-ui";
import { type VNode, type VNodeChild } from "vue";

import { naiveElement } from "../renderers/nativeElement";

/** The current page takes the primary colour, a destructive action the error colour. */
function buttonType(attrs: Attrs): "primary" | "error" | undefined {
  if (attrs["aria-current"] === "page") return "primary";
  return isDangerColor(String(attrs["data-color"])) ? "error" : undefined;
}

/**
 * NButton's public attrType forwards the native type to its button. An icon
 * stands in the button's own icon slot, before the content.
 */
export function naiveButton(
  attrs: Attrs,
  content: VNodeChild,
  appearance: Pick<
    ButtonProps,
    "tag" | "text" | "size" | "type" | "quaternary"
  > = {},
  icon?: () => VNodeChild
): VNode {
  const { type, ...nativeAttrs } = attrs;
  return naiveElement(
    NButton,
    {
      ...appearance,
      // Naive's synthetic focus cancels mousedown, preventing native drags
      // from both a handle and a sortable button inside a draggable header.
      nativeFocusBehavior: true,
      ...nativeAttrs,
      attrType: type === "submit" || type === "reset" ? type : "button",
      size: appearance.size ?? "small",
      type: buttonType(attrs) ?? appearance.type,
    },
    icon ? { default: () => content, icon } : () => content
  );
}
