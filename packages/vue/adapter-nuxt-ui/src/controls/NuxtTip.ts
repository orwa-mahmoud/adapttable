import { type ControlHintTipProps, withProps } from "@adapttable/vue/adapter";
import UTooltip from "@nuxt/ui/components/Tooltip.vue";
import { h, type VNode } from "vue";

/**
 * Nuxt UI's tooltip for a control on the page, mounted where the table's
 * `UApp` mounts its overlays.
 */
export const NuxtTip = /* @__PURE__ */ withProps(
  function NuxtTip(props: ControlHintTipProps): VNode {
    return h(UTooltip, {
      text: props.text,
      reference: props.anchor,
      open: props.open,
      "onUpdate:open": (open: boolean) => {
        if (!open) props.onClose();
      },
    });
  },
  ["text", "anchor", "open", "onClose"]
);
