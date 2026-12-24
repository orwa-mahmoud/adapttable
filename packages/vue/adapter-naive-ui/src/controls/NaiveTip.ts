import type { ControlHintTipProps } from "@adapttable/vue/adapter";
import { NTooltip } from "naive-ui";
import { defineComponent, h, shallowRef, watch } from "vue";

import { useNaiveOverlayContainer } from "./overlayContainer";

/** The room a hint of one line needs above its control. */
const ROOM_PX = 44;

/**
 * Naive UI's tooltip for a control on the page, mounted where the table's
 * overlays do. It stands at a point, so it goes when the page scrolls.
 */
export const NaiveTip = /* @__PURE__ */ defineComponent(
  (props: ControlHintTipProps) => {
    const container = useNaiveOverlayContainer();
    const point = shallowRef({ x: 0, y: 0, above: true });
    watch(
      () => props.open,
      (open, _previous, onCleanup) => {
        if (!open) return;
        const box = props.anchor.getBoundingClientRect();
        const above = box.top >= ROOM_PX;
        point.value = {
          x: box.left + box.width / 2,
          y: above ? box.top : box.bottom,
          above,
        };
        const close = () => {
          props.onClose();
        };
        window.addEventListener("scroll", close, true);
        onCleanup(() => {
          window.removeEventListener("scroll", close, true);
        });
      },
      { immediate: true }
    );
    return () =>
      h(
        NTooltip,
        {
          trigger: "manual",
          show: props.open,
          x: point.value.x,
          y: point.value.y,
          placement: point.value.above ? "top" : "bottom",
          to: container(),
        },
        { default: () => props.text }
      );
  },
  {
    name: "NaiveTip",
    props: ["text", "anchor", "open", "onClose"],
  }
);
