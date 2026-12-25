/** Where a floating surface of a kit without a positioning library stands. */

/** The room a surface has beside its anchor, in pixels. @public */
export interface AnchorRoom {
  readonly maxWidth: number;
  readonly maxHeight: number;
  /** The width of the anchor itself. */
  readonly anchorWidth: number;
}

/** The space kept clear at the edges of the window. */
const GUTTER = 8;
/** The space between a surface and its anchor. */
const GAP = 4;
const MAX_HEIGHT = 560;

/**
 * Puts a surface beside its anchor: under it, or above when there is more room
 * there, and inside the window.
 *
 * @param panel - The surface.
 * @param anchor - What it belongs to.
 * @param dir - The direction it opens in.
 * @param align - The edge of the anchor it is held to.
 * @param fit - Limits the surface to the room it has, before it is measured.
 *
 * @public
 */
export function placeBesideAnchor(
  panel: HTMLElement,
  anchor: HTMLElement,
  dir: "ltr" | "rtl",
  align: "start" | "end",
  fit: (room: AnchorRoom) => void
): void {
  const view = panel.ownerDocument.defaultView;
  if (!view) return;
  const bounds = anchor.getBoundingClientRect();
  const viewport =
    panel.ownerDocument.documentElement.clientWidth || view.innerWidth;
  const below = Math.max(0, view.innerHeight - bounds.bottom - GAP - GUTTER);
  const above = Math.max(0, bounds.top - GAP - GUTTER);
  const desired = Math.min(
    MAX_HEIGHT,
    Math.max(panel.scrollHeight, panel.getBoundingClientRect().height)
  );
  const down = below >= Math.min(desired, 240) || below >= above;
  panel.style.position = "fixed";
  panel.style.inset = "auto";
  fit({
    maxWidth: Math.max(0, viewport - GUTTER * 2),
    maxHeight: Math.min(MAX_HEIGHT, down ? below : above),
    anchorWidth: bounds.width,
  });
  const rect = panel.getBoundingClientRect();
  const left =
    (dir === "rtl") === (align === "end")
      ? bounds.left
      : bounds.right - rect.width;
  const top = down ? bounds.bottom + GAP : bounds.top - GAP - rect.height;
  const within = (at: number, size: number): string =>
    `${String(Math.max(GUTTER, Math.min(at, size - GUTTER)))}px`;
  panel.style.left = within(left, viewport - rect.width);
  panel.style.top = within(top, view.innerHeight - rect.height);
}
