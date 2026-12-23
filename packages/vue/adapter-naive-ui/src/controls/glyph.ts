import { NIcon } from "naive-ui";
import { h, type VNode, type VNodeChild } from "vue";

/** NIcon renders an `<i>`; a character drawn in it stands upright. */
const UPRIGHT = { fontStyle: "normal" } as const;

/** A decorative character or drawing in Naive UI's icon box. */
export function naiveGlyph(content: () => VNodeChild): VNode {
  return h(
    NIcon,
    { "aria-hidden": true, style: UPRIGHT },
    { default: content }
  );
}
