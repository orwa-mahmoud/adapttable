import { NTooltip } from "naive-ui";
import {
  defineComponent,
  h,
  type PropType,
  type VNode,
  type VNodeChild,
} from "vue";

import { useNaiveOverlayContainer } from "./overlayContainer";

/** One control with its hint. The hint mounts where the table's overlays do. */
const NaiveHint = /* @__PURE__ */ defineComponent(
  (
    props: { readonly text: string; readonly disabled?: boolean },
    { slots }
  ) => {
    const container = useNaiveOverlayContainer();
    return () =>
      h(
        NTooltip,
        { to: container(), disabled: props.disabled },
        { trigger: () => slots.default?.(), default: () => props.text }
      );
  },
  {
    name: "NaiveHint",
    props: {
      text: { type: String as PropType<string> },
      disabled: { type: Boolean as PropType<boolean | undefined> },
    },
  }
);

/**
 * Naive UI's tooltip around one control. The control keeps its own accessible
 * name; the tooltip shows `text` beside it for a pointer.
 *
 * @param text - What the tooltip says.
 * @param control - Draws the one control the tooltip belongs to.
 * @param options - The control's key among its siblings, and whether the
 *   tooltip stays closed.
 */
export function naiveTooltip(
  text: string,
  control: () => VNodeChild,
  options: { readonly key?: PropertyKey; readonly disabled?: boolean } = {}
): VNode {
  return h(
    NaiveHint,
    { key: options.key, text, disabled: options.disabled },
    { default: control }
  );
}
