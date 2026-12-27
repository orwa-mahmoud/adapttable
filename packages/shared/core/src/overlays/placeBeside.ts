/** The gap kept between a panel and the window's edge. */
const GUTTER = 8;
/** The gap between a panel and its trigger. */
const GAP = 4;

/**
 * How a panel stands beside its trigger.
 *
 * @public
 */
export interface PlaceBesideOptions {
  /** The edge of the trigger the panel lines up with. Default `"end"`. */
  readonly align?: "start" | "end";
  /** The most height the panel takes, in pixels. Default 560. */
  readonly tallest?: number;
  /**
   * The room below that is enough for a panel taller than it: with less, and
   * more room above, it opens above. Absent, the panel has to fit whole.
   */
  readonly enough?: number;
}

/**
 * Put a `position: fixed` panel under its trigger, or above it where the window
 * has more room there. The panel stays inside the window, as wide as its
 * content allows, and scrolls when it is taller than the room it has.
 *
 * @param panel - The open panel.
 * @param trigger - The control that opened it.
 * @param dir - The text direction the panel is read in.
 * @param options - The edge it lines up with, and its height.
 *
 * @public
 */
export function placeBeside(
  panel: HTMLElement,
  trigger: HTMLElement,
  dir: "ltr" | "rtl" = "ltr",
  { align = "end", tallest = 560, enough = tallest }: PlaceBesideOptions = {}
): void {
  const view = panel.ownerDocument.defaultView;
  if (!view) return;
  const { style } = panel;
  const anchor = trigger.getBoundingClientRect();
  const windowWidth =
    panel.ownerDocument.documentElement.clientWidth || view.innerWidth;
  // A panel as wide as its content is squeezed by whatever lies between its
  // own left edge and the window's right one, so it is measured from the left.
  style.left = "0px";
  style.right = "auto";
  style.transform = "";
  style.boxSizing = "border-box";
  style.maxWidth = `${String(Math.max(0, windowWidth - GUTTER * 2))}px`;
  // `scrollHeight` is the whole content while the panel stays constrained:
  // lifting the limit to measure would move a scrolled panel.
  const wanted = Math.min(
    tallest,
    enough,
    Math.max(panel.scrollHeight, panel.getBoundingClientRect().height || 0)
  );
  const below = Math.max(0, view.innerHeight - anchor.bottom - GAP - GUTTER);
  const above = Math.max(0, anchor.top - GAP - GUTTER);
  const under = below >= wanted || below >= above;
  style.maxHeight = `${String(Math.min(tallest, under ? below : above))}px`;
  const height = panel.getBoundingClientRect().height || 0;
  const top = under ? anchor.bottom + GAP : anchor.top - GAP - height;
  style.top = `${String(
    Math.round(within(top, view.innerHeight - GUTTER - height))
  )}px`;
  const width = panel.offsetWidth || panel.getBoundingClientRect().width;
  const left =
    (dir === "rtl") === (align === "end") ? anchor.left : anchor.right - width;
  style.left = `${String(
    Math.round(within(left, windowWidth - GUTTER - width))
  )}px`;
  // Inside a transformed ancestor `left` is not counted from the window.
  const drawn = panel.getBoundingClientRect();
  let shift = 0;
  if (drawn.left < GUTTER) shift = GUTTER - drawn.left;
  else if (drawn.right > windowWidth - GUTTER)
    shift = windowWidth - GUTTER - drawn.right;
  if (shift !== 0) {
    style.transform = `translateX(${String(Math.round(shift))}px)`;
  }
}

/** `position` kept between the window's gutter and `last`. */
function within(position: number, last: number): number {
  return Math.max(GUTTER, Math.min(position, last));
}
