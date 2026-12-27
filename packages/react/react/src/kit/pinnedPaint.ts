import { PIN_Z, pinnedEdgeCellStyle } from "@adapttable/core/binding";
import type { CSSProperties } from "react";

import type { KitDesktopPaint } from "./desktopTable";

/**
 * An opaque surface that takes its row's tint: a row sets
 * `--adapttable-pin-tint` while it is hovered or selected, and the cells that
 * stick over the others show that colour laid over the surface.
 *
 * @param surface - The opaque colour behind the cell.
 * @returns A CSS `background` value.
 *
 * @public
 */
export function tintedSurface(surface: string): string {
  const tint = "var(--adapttable-pin-tint, transparent)";
  return `linear-gradient(${tint}, ${tint}), ${surface}`;
}

/**
 * The style of a selected body row: its tint, handed to its pinned cells too.
 *
 * @param tint - The kit's selected-row colour.
 * @returns The row's inline style.
 *
 * @public
 */
export function selectedRowStyle(tint: string): CSSProperties {
  const style: CSSProperties & { "--adapttable-pin-tint": string } = {
    background: tint,
    "--adapttable-pin-tint": tint,
  };
  return style;
}

/**
 * The body rail and pinned-cell paint of a kit whose pinned surfaces are one
 * colour: a rail that sticks sideways sits on it, a pinned row's other rails
 * take it too, and a pinned cell takes it unless its column brings its own.
 * Each shows its row's tint through {@link tintedSurface}.
 *
 * @param surface - The colour behind every pinned surface.
 * @returns The `rail` and `cell` of a {@link KitDesktopPaint}.
 *
 * @public
 */
export function pinnedSurfacePaint(
  surface: string
): Pick<KitDesktopPaint, "rail" | "cell"> {
  const background = tintedSurface(surface);
  const pinnedRowRail: CSSProperties = { background };
  return {
    rail: (side, pinned, inset, row) =>
      pinnedEdgeCellStyle(side, pinned, PIN_Z.body, background, inset) ??
      (row.rowPinned ? pinnedRowRail : undefined),
    cell: (pin) =>
      pin ? { ...pin, background: pin.background ?? background } : undefined,
  };
}
