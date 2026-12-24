import { h, type VNode } from "vue";
import { VaPopover } from "vuestic-ui";

import { LAYER_CLASS } from "../overlays/layer";

type HintAttrs = Record<string, unknown>;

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
export function withVuesticHint(
  hint: {
    readonly text: string | undefined;
    readonly name?: string;
    readonly disabled?: boolean;
    readonly key?: PropertyKey;
  },
  draw: (attrs: HintAttrs) => VNode
): VNode {
  const { text, name, disabled, key } = hint;
  if (!text) return draw({ key });
  if (disabled) return draw({ key, title: text });
  const description = text === name ? undefined : text;
  return h(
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
        h("span", { style: { display: "inline-flex" } }, [
          draw({ "aria-description": description }),
        ]),
    }
  );
}
