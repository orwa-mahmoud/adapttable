import {
  defineComponent,
  h,
  type PropType,
  type VNode,
  type VNodeChild,
} from "vue";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../components/tooltip";
import { useShadcnPortalContainer } from "./portal";

/** One control with its hint. The hint mounts where the table's overlays do. */
const ShadcnHint = /* @__PURE__ */ defineComponent(
  (props: { readonly text: string }, { slots }) => {
    const container = useShadcnPortalContainer();
    return () =>
      h(TooltipProvider, null, () =>
        h(Tooltip, null, () => [
          h(TooltipTrigger, { asChild: true }, () => slots.default?.()),
          h(TooltipContent, { portalTo: container() }, () => props.text),
        ])
      );
  },
  {
    name: "ShadcnHint",
    props: { text: { type: String as PropType<string> } },
  }
);

/**
 * shadcn-vue's tooltip around one control. The control keeps its own
 * accessible name; the tooltip shows `text` beside it for a pointer and for
 * the keyboard focus.
 *
 * @param text - What the tooltip says.
 * @param control - Draws the one control the tooltip belongs to.
 * @param key - The control's key among its siblings.
 */
export function shadcnTooltip(
  text: string,
  control: () => VNodeChild,
  key?: PropertyKey
): VNode {
  return h(ShadcnHint, { key, text }, { default: control });
}
