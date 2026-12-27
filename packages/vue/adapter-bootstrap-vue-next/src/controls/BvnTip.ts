import { type ControlHintTipProps, withProps } from "@adapttable/vue/adapter";
import { BTooltip } from "bootstrap-vue-next";
import { h, type VNode } from "vue";

/**
 * BootstrapVue Next's tooltip for a control on the page. It is drawn beside its
 * control, so it shows in a fullscreen table too.
 */
export const BvnTip = /* @__PURE__ */ withProps(
  function BvnTip(props: ControlHintTipProps): VNode {
    return h(
      BTooltip,
      {
        target: props.anchor,
        manual: true,
        modelValue: props.open,
        noninteractive: true,
        strategy: "fixed",
      },
      { default: () => props.text }
    );
  },
  ["text", "anchor", "open", "onClose"]
);
