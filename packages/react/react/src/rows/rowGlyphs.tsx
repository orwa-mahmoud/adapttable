/**
 * Which glyph a row's control shows: the host's own first, then the kit's. A
 * kit hands over its frame and its drawings and keeps their look.
 */
import {
  DELETE_ROW_ACTION_KEY,
  DUPLICATE_ROW_ACTION_KEY,
  PIN_BOTTOM_ACTION_KEY,
  PIN_TOP_ACTION_KEY,
  UNPIN_ROW_ACTION_KEY,
} from "@adapttable/core/binding";
import type { ComponentType, ReactNode } from "react";

/**
 * A glyph made of paths, in the kit's own SVG frame.
 *
 * @typeParam TProps - The frame's own props, such as its size.
 * @param Frame - The kit's frame: its size, stroke and corners.
 * @param paths - What each path draws.
 * @returns The glyph, taking the frame's own props.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function pathGlyph<TProps extends object>(
  Frame: ComponentType<TProps & { children: ReactNode }>,
  ...paths: readonly string[]
): (props: Readonly<TProps>) => ReactNode {
  return function Glyph(props) {
    return (
      <Frame {...props}>
        {paths.map((d) => (
          <path key={d} d={d} />
        ))}
      </Frame>
    );
  };
}

/**
 * A glyph made of dots, in the kit's own SVG frame.
 *
 * @typeParam TProps - The frame's own props, such as its size.
 * @param Frame - The kit's frame: its size, stroke and corners.
 * @param centers - Where each dot sits, as x and y in the frame's own units.
 * @returns The glyph, taking the frame's own props.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function dotsGlyph<TProps extends object>(
  Frame: ComponentType<TProps & { children: ReactNode }>,
  ...centers: readonly (readonly [x: number, y: number])[]
): (props: Readonly<TProps>) => ReactNode {
  return function Glyph(props) {
    return (
      <Frame {...props}>
        {centers.map(([x, y]) => (
          <circle key={`${x} ${y}`} cx={x} cy={y} r="1" />
        ))}
      </Frame>
    );
  };
}

/**
 * The three dots of a "more" button, one above the other.
 *
 * @typeParam TProps - The frame's own props, such as its size.
 * @param Frame - The kit's frame, 24 units across.
 * @returns The glyph, taking the frame's own props.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function verticalDotsGlyph<TProps extends object>(
  Frame: ComponentType<TProps & { children: ReactNode }>
): (props: Readonly<TProps>) => ReactNode {
  return dotsGlyph(Frame, [12, 5], [12, 12], [12, 19]);
}

/**
 * The kit's drawings for the built-in row actions.
 *
 * @public
 */
export interface RowActionGlyphs {
  readonly Duplicate: ComponentType;
  readonly Delete: ComponentType;
  readonly PinTop: ComponentType;
  readonly PinBottom: ComponentType;
  readonly Unpin: ComponentType;
}

/**
 * Build the lookup of a row action's glyph.
 *
 * @param glyphs - The kit's drawings for the built-in actions.
 * @returns For an action, its own `icon`, else the kit's drawing, else
 *   `undefined`: the action shows its caption.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createRowActionIcons(
  glyphs: RowActionGlyphs
): (
  action: Readonly<{ key: string; icon?: unknown }>
) => ReactNode | undefined {
  const byKey: Readonly<Record<string, ComponentType | undefined>> = {
    [DUPLICATE_ROW_ACTION_KEY]: glyphs.Duplicate,
    [DELETE_ROW_ACTION_KEY]: glyphs.Delete,
    [PIN_TOP_ACTION_KEY]: glyphs.PinTop,
    [PIN_BOTTOM_ACTION_KEY]: glyphs.PinBottom,
    [UNPIN_ROW_ACTION_KEY]: glyphs.Unpin,
  };
  return function iconForRowAction({ key, icon }) {
    const Glyph = byKey[key];
    return (icon as ReactNode | undefined) ?? (Glyph && <Glyph />);
  };
}

/**
 * The kit's drawings for a row's edit, save and cancel controls.
 *
 * @public
 */
export interface RowEditGlyphs {
  readonly Edit: ComponentType;
  readonly Save: ComponentType;
  readonly Cancel: ComponentType;
}

/**
 * Build the lookup of a row-mode control's glyph.
 *
 * @param glyphs - The kit's drawings.
 * @returns For a control's part name and the host's `icon`, the glyph: a node
 *   of the host's replaces the kit's, and `false` asks for the caption as text.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createRowEditIcons(
  glyphs: RowEditGlyphs
): (part: string, icon?: unknown) => ReactNode {
  const byPart: Readonly<Record<string, ComponentType | undefined>> = {
    "row-edit-begin": glyphs.Edit,
    "row-edit-save": glyphs.Save,
    "row-edit-cancel": glyphs.Cancel,
  };
  return function iconForRowEditPart(part, icon) {
    if (icon === false) return undefined;
    const Glyph = byPart[part];
    return (icon as ReactNode | undefined) ?? (Glyph && <Glyph />);
  };
}

/**
 * {@link createRowEditIcons} with the shared drawings, a pencil, a check mark
 * and a cross, in the kit's own SVG frame.
 *
 * @param Frame - The kit's frame, 24 units across.
 * @returns The lookup of a row-mode control's glyph.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function rowEditIconsIn(
  Frame: ComponentType<{ children: ReactNode }>
): (part: string, icon?: unknown) => ReactNode {
  return createRowEditIcons({
    Edit: pathGlyph<object>(
      Frame,
      "M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3z",
      "M13.5 6.5l4 4"
    ),
    Save: pathGlyph<object>(Frame, "M5 12.5l4.5 4.5L19 7.5"),
    Cancel: pathGlyph<object>(Frame, "M6 6l12 12M18 6L6 18"),
  });
}
