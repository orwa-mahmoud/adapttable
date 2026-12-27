/** The glyphs every Vue kit draws the same: one path each, in one place. */
import type { SortDirection } from "@adapttable/core";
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

/**
 * A magnifier in a 24 by 24 box, at 16 pixels.
 *
 * @param className - The table's class for it.
 *
 * @public
 */
export function searchGlyph(className: string | undefined): VNode {
  return h(
    "svg",
    {
      "data-adapttable-part": "search-icon",
      class: className,
      viewBox: "0 0 24 24",
      width: 16,
      height: 16,
      "aria-hidden": true,
      fill: "none",
      stroke: "currentColor",
    },
    [h("circle", { cx: 10, cy: 10, r: 6 }), h("path", { d: "m15 15 5 5" })]
  );
}

/** An arrow for each direction, and one each way for a column not sorted. */
const SORT_PATHS = {
  asc: "M12 19V5M6 11l6-6 6 6",
  desc: "M12 5v14M6 13l6 6 6-6",
  none: "M8 9l4-4 4 4M8 15l4 4 4-4",
} as const;

/**
 * The arrow beside a sortable header's name, at the size of the text around
 * it: up or down for the sorted column, both and faint for the others.
 *
 * @param direction - The column's sort direction, absent when unsorted.
 *
 * @public
 */
export function sortGlyph(direction: SortDirection | undefined): VNode {
  return h(
    "svg",
    {
      "aria-hidden": "true",
      focusable: "false",
      width: "1em",
      height: "1em",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": 2,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      style: {
        flex: "none",
        verticalAlign: "-0.125em",
        marginInlineStart: "0.25em",
        opacity: direction ? 1 : 0.45,
      },
    },
    [h("path", { d: SORT_PATHS[direction ?? "none"] })]
  );
}
