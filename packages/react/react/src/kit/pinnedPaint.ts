"use no memo";

import { PIN_Z, pinnedEdgeCellStyle } from "@adapttable/core/binding";
import type { CSSProperties } from "react";

import type { KitDesktopPaint } from "./desktopTable";

/**
 * The body rail and pinned-cell paint of a kit whose pinned surfaces are one
 * colour: a rail that sticks sideways sits on it, a pinned row's other rails
 * take it too, and a pinned cell takes it unless its column brings its own.
 *
 * @param background - The colour behind every pinned surface.
 * @returns The `rail` and `cell` of a {@link KitDesktopPaint}.
 *
 * @public
 */
export function pinnedSurfacePaint(
  background: string
): Pick<KitDesktopPaint, "rail" | "cell"> {
  const pinnedRowRail: CSSProperties = { background };
  return {
    rail: (side, pinned, inset, row) =>
      pinnedEdgeCellStyle(side, pinned, PIN_Z.body, background, inset) ??
      (row.rowPinned ? pinnedRowRail : undefined),
    cell: (pin) =>
      pin ? { ...pin, background: pin.background ?? background } : undefined,
  };
}
