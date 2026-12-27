import { placeBeside } from "@adapttable/react/adapter";

/** Breathing room kept between an overlay and the viewport edge, in px. */
export const VIEWPORT_GUTTER = 8;

/**
 * Pin a `position: fixed` overlay under `trigger`, aligned to the inline-end
 * edge. It opens above when it fits better there, and scrolls when it is
 * taller than the room it has, or than `tallest`.
 */
export function placeOverlayBelowTrigger(
  overlay: HTMLElement,
  trigger: HTMLElement,
  dir: "ltr" | "rtl" = "ltr",
  tallest?: number
): void {
  placeBeside(overlay, trigger, dir, { tallest });
}

/** As `placeOverlayBelowTrigger`, aligned to the trigger's inline-start edge. */
export function placeOverlayFromTriggerStart(
  overlay: HTMLElement,
  trigger: HTMLElement,
  dir: "ltr" | "rtl" = "ltr",
  tallest?: number
): void {
  placeBeside(overlay, trigger, dir, { align: "start", tallest });
}
