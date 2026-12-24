import type { ControlHintTipProps } from "@adapttable/vue/adapter";
import { defineComponent, h } from "vue";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../components/tooltip";
import { useShadcnPortalContainer } from "./portal";

/**
 * shadcn-vue's tooltip for a control on the page, mounted where the table's
 * overlays do. Its trigger draws nothing: it only points at the control.
 */
export const ShadcnTip = /* @__PURE__ */ defineComponent(
  (props: ControlHintTipProps) => {
    const container = useShadcnPortalContainer();
    const close = (open: boolean): void => {
      if (!open) props.onClose();
    };
    const parts = () => [
      h(TooltipTrigger, { asChild: true, reference: props.anchor }),
      h(TooltipContent, { portalTo: container() }, () => props.text),
    ];
    return () =>
      h(TooltipProvider, null, () =>
        h(Tooltip, { open: props.open, "onUpdate:open": close }, parts)
      );
  },
  {
    name: "ShadcnTip",
    props: ["text", "anchor", "open", "onClose"],
  }
);
