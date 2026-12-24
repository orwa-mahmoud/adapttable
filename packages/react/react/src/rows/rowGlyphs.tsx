/**
 * Which glyph a row's control shows: the host's own first, then the kit's by
 * name. A kit hands over its drawings and keeps their look.
 */
import type { ReactNode } from "react";

/**
 * The glyph of a row action.
 *
 * @param action - The action; its `icon` wins over the kit's.
 * @param glyphs - The kit's glyphs by action key, for the built-in actions.
 * @returns The glyph, or `undefined` for an action that shows its caption.
 *
 * @public
 */
export function rowActionIcon(
  action: Readonly<{ key: string; icon?: unknown }>,
  glyphs: Readonly<Record<string, ReactNode>>
): ReactNode | undefined {
  return (action.icon as ReactNode | undefined) ?? glyphs[action.key];
}

/**
 * The glyph of a row-mode control.
 *
 * @param part - The control's part name.
 * @param icon - The host's answer, which wins: a node replaces the glyph and
 *   `false` asks for the caption as text.
 * @param glyphs - The kit's glyphs by part name.
 * @returns The glyph, or `undefined` for a control that shows its caption.
 *
 * @public
 */
export function rowEditIcon(
  part: string,
  icon: unknown,
  glyphs: Readonly<Record<string, ReactNode>>
): ReactNode {
  if (icon === false) return undefined;
  return (icon as ReactNode | undefined) ?? glyphs[part];
}
