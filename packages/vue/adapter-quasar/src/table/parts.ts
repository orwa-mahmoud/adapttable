import type { Attrs } from "@adapttable/vue";
import { mergeVueAttrs } from "@adapttable/vue/adapter";
import { QTd } from "quasar";
import { h, type VNode, type VNodeChild } from "vue";

import { quasarAttrs } from "../controls/controlAttrs";
import QuasarNativeTarget from "./QuasarNativeTarget.vue";
import QuasarPart from "./QuasarPart.vue";

/** Public kit roots retain the exact native target supplied by the model. */
export function part(
  kind: "row" | "header" | "cell" | "card" | "section" | "separator",
  attrs: Attrs,
  content: VNodeChild = []
): VNode {
  // A cell nobody asked the element of is Quasar's cell itself; the wrapper
  // that follows an element ref is for the parts that carry one.
  if (kind === "cell" && typeof attrs.ref !== "function")
    return h(QTd, quasarAttrs(attrs), { default: () => content });
  return h(
    QuasarPart,
    {
      kind,
      attrs,
      key:
        typeof attrs.key === "string" ||
        typeof attrs.key === "number" ||
        typeof attrs.key === "symbol"
          ? attrs.key
          : undefined,
    },
    { default: () => content }
  );
}

export function paint(attrs: Attrs, name: string, className?: unknown): Attrs {
  return mergeVueAttrs(attrs, {
    "data-adapttable-part": name,
    class: className,
  });
}

/** Native semantic boundaries still own refs in setup rather than render time. */
export function nativePart(
  tag: "table" | "div" | "dd",
  attrs: Attrs,
  content: VNodeChild
) {
  return h(QuasarNativeTarget, { tag, attrs }, { default: () => content });
}
