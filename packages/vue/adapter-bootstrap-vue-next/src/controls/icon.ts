import { h, type VNode } from "vue";

/**
 * A decorative inline SVG in a span that takes the surrounding text size and
 * `currentColor`, so the glyph follows the Bootstrap theme without a second
 * icon package in the adapter's dependencies.
 */
export function bvnIcon(
  attrs: Readonly<Record<string, unknown>>,
  glyph: VNode
): ReturnType<typeof h> {
  const { class: className, ...rest } = attrs;
  return h(
    "span",
    { ...rest, class: ["adapttable-bootstrap-vue-next-icon", className] },
    glyph
  );
}
