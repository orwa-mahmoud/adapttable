import type { Attrs } from "@adapttable/vue";
import { type ButtonProps, NButton } from "naive-ui";
import { type VNode, type VNodeChild } from "vue";

import { naiveElement } from "../renderers/nativeElement";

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
      // The current page takes the primary colour.
      type: attrs["aria-current"] === "page" ? "primary" : appearance.type,
    },
    icon ? { default: () => content, icon } : () => content
  );
}
