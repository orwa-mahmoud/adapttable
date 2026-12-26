/** What a kit draws inside a row-mode control. */
import type {
  IconDescriptor,
  RowEditButtonProps,
} from "@adapttable/core/binding";

/** A 16px glyph: a 2px round stroke on a 24-grid. */
function rowEditGlyph(paths: readonly string[]): IconDescriptor {
  return {
    viewBox: "0 0 24 24",
    width: 16,
    height: 16,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    focusable: "false",
    shapes: paths.map((d) => ({ tag: "path", d })),
  };
}

function rowEditGlyphs(): Readonly<Record<string, IconDescriptor>> {
  return {
    "row-edit-begin": rowEditGlyph([
      "M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3z",
      "M13.5 6.5l4 4",
    ]),
    "row-edit-save": rowEditGlyph(["M5 12.5l4.5 4.5L19 7.5"]),
    "row-edit-cancel": rowEditGlyph(["M6 6l12 12M18 6L6 18"]),
  };
}

/**
 * The glyph of each row-mode control, by its part. The call is marked pure, so
 * a table that edits no rows drops it.
 */
const ROW_EDIT_GLYPHS = /* @__PURE__ */ rowEditGlyphs();

/**
 * What a row-mode control draws: a glyph, the host's own icon, or its label.
 *
 * @public
 */
export type RowEditButtonFace =
  | { readonly kind: "glyph"; readonly glyph: IconDescriptor }
  | { readonly kind: "host"; readonly icon: unknown }
  | { readonly kind: "label" };

/**
 * What a kit's row-mode button is given: the control, and what to draw in it.
 *
 * @public
 */
export interface RowEditButtonSlotProps extends RowEditButtonProps {
  /** The glyph, the host's icon, or the label. */
  readonly face: RowEditButtonFace;
}

/**
 * Resolve what a row-mode control draws. The host's `icon` wins: a value
 * replaces the glyph and `false` asks for the label as text; with neither, the
 * part's own glyph is drawn and the label becomes the tooltip.
 *
 * @param props - The control's props.
 * @returns What to draw inside the button.
 */
export function rowEditButtonFace({
  icon,
  part,
}: RowEditButtonProps): RowEditButtonFace {
  if (icon === false) return { kind: "label" };
  if (icon !== undefined && icon !== null) return { kind: "host", icon };
  const glyph = ROW_EDIT_GLYPHS[part];
  return glyph ? { kind: "glyph", glyph } : { kind: "label" };
}
