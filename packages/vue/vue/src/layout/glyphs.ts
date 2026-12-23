/** The glyphs every Vue kit draws the same: one path each, in one place. */
import { h, type VNode } from "vue";

/**
 * A funnel in a 24 by 24 box, for a kit icon that takes a path.
 *
 * @public
 */
export const FUNNEL_PATH = "M3 4h18l-7 8v7l-4 2v-9z";

/**
 * A pin in a 24 by 24 box, for a kit icon that takes a path.
 *
 * @public
 */
export const PIN_PATH = "M8 3h8v6l2 3v2H6v-2l2-3V3ZM12 14v7";

/**
 * The filter funnel, solid or in outline. The kit's `attrs` size and name it.
 *
 * @param attrs - The `svg` element's attributes beside its view box.
 * @param outline - Draws the outline, at this stroke width when one is given.
 *
 * @public
 */
export function funnelGlyph(
  attrs: Readonly<Record<string, unknown>>,
  outline?: { readonly strokeWidth?: number }
): VNode {
  return h("svg", { viewBox: "0 0 24 24", ...attrs }, [
    h(
      "path",
      outline
        ? {
            d: FUNNEL_PATH,
            fill: "none",
            stroke: "currentColor",
            "stroke-width": outline.strokeWidth,
          }
        : { d: FUNNEL_PATH }
    ),
  ]);
}

/**
 * A pin in outline, at the size of the text around it.
 *
 * @public
 */
export function pinGlyph(): VNode {
  return h(
    "svg",
    {
      "aria-hidden": "true",
      width: "1em",
      height: "1em",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": 2,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    },
    [h("path", { d: PIN_PATH })]
  );
}
