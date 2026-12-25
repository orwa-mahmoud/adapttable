import { placeBesideAnchor } from "@adapttable/vue/adapter";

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
  placeBesideAnchor(panel, anchor, dir, align, ({ maxWidth, maxHeight }) => {
    panel.style.transform = "";
    panel.style.maxWidth = `${maxWidth}px`;
    panel.style.maxHeight = `${maxHeight}px`;
  });
}
