import { hintsIn } from "@adapttable/vue/adapter";
import { h } from "vue";
import { VaPopover } from "vuestic-ui";

import { LAYER_CLASS } from "../overlays/layer";

/** Where the hint mounts: the fullscreen table, else Vuestic UI's own layer. */
function hintContainer(): HTMLElement | undefined {
  if (typeof document === "undefined") return undefined;
  const fullscreen = document.fullscreenElement;
  return fullscreen instanceof HTMLElement ? fullscreen : undefined;
}

/**
 * A control with its hint in Vuestic UI's own tooltip. The control keeps its
 * name; a hint that says more than the name is its description. A disabled
 * control takes no pointer, so it keeps the native `title`. A
 * wrapper opens the tooltip, because Vuestic UI writes a role and state
 * attributes on the element that does.
 */
export const withVuesticHint = /* @__PURE__ */ hintsIn(
  ({ key, text }, control) =>
    h(
      VaPopover,
      {
        key,
        message: text,
        role: "none",
        ariaLabel: "",
        trigger: "hover",
        // Otherwise closing a hint takes the focus to its control, wherever the
        // reader is by then.
        keyboardNavigation: false,
        contentClass: LAYER_CLASS,
        teleport: hintContainer(),
      },
      {
        default: () =>
          h("span", { style: { display: "inline-flex" } }, [control()]),
      }
    )
);
