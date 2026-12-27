/** Where an overlay stands beside its trigger, and above what. */
import { placeBeside } from "@adapttable/angular/adapter";

/** Above sticky headers and pinned cells, so nothing bleeds through. */
export const OVERLAY_Z = 10050;

/**
 * End-align in LTR and start-align in RTL. Prefer the space below the
 * trigger, open above when it fits better, and keep the scrollable panel
 * within the window.
 */
export function placeOverlayBelowTrigger(
  overlay: HTMLElement,
  trigger: HTMLElement,
  dir: "ltr" | "rtl"
): void {
  // Keep a useful scrollable card beside its trigger rather than moving a tall
  // form above it when there is already enough room below to use it.
  placeBeside(overlay, trigger, dir, { enough: 240 });
}
