/** What a control's hint says, and when, apart from the kit's tooltip. */
import type { VNode } from "vue";

import type { ControlHint } from "../onDemand/hintsOnDemand";

/**
 * A kit's hints in its own tooltip. A control keeps its name; a hint that says
 * more than the name is its description. A disabled control takes no pointer,
 * so it keeps the native `title`.
 *
 * @param tooltip - Draws the kit's tooltip around the control.
 * @returns Draws a control with its hint.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function hintsIn(
  tooltip: (
    hint: { readonly key: PropertyKey | undefined; readonly text: string },
    control: () => VNode
  ) => VNode
): (
  hint: ControlHint,
  draw: (attrs: Record<string, unknown>) => VNode
) => VNode {
  return ({ text, name, disabled, key }, draw) => {
    if (!text) return draw({ key });
    if (disabled) return draw({ key, title: text });
    return tooltip({ key, text }, () =>
      draw({ "aria-description": text === name ? undefined : text })
    );
  };
}
