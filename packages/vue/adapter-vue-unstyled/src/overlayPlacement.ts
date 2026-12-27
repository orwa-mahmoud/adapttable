import { placeBeside } from "@adapttable/vue/adapter";

/** The edge of a floating surface that no class styles: faint, in any theme. */
export const SURFACE_BORDER =
  "1px solid color-mix(in srgb, currentColor 20%, transparent)";

/** Keep a native surface adjacent to its trigger and inside the viewport. */
export function placeNativeOverlay(
  panel: HTMLElement,
  anchor: HTMLElement,
  dir: "ltr" | "rtl",
  align: "start" | "end" = "end"
): void {
  if (!panel.ownerDocument.defaultView) return;
  panel.style.position = "fixed";
  panel.style.inset = "auto";
  placeBeside(panel, anchor, dir, { align, enough: 240 });
}
