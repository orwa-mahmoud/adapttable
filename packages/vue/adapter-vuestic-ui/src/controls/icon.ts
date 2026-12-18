import { h, type VNode } from "vue";

/**
 * A decorative inline SVG in Vuestic UI's own icon box (`va-icon`), so the
 * glyph takes the kit's icon sizing and `currentColor`. The table draws its
 * glyphs as SVG, so its own controls need no icon font on the page.
 */
export function vuesticIcon(
  attrs: Readonly<Record<string, unknown>>,
  glyph: VNode
): ReturnType<typeof h> {
  const { class: className, ...rest } = attrs;
  return h("span", { ...rest, class: ["va-icon", className] }, glyph);
}
