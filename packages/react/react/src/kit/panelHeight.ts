/**
 * The height a panel beside its trigger can take before it reaches an edge of
 * the window.
 */

/** The smallest height kept beside a trigger, so a panel never collapses. */
const MIN_PANEL_HEIGHT = 120;
/** The gap kept between a panel and the edge of the window. */
const WINDOW_MARGIN = 8;

/**
 * The height a panel opened from `anchor` can take: the room under it or over
 * it, whichever is more, since a popover without room below opens above. At
 * least {@link MIN_PANEL_HEIGHT} and at most `cap`; `cap` before the anchor is
 * measured. `inset` is what the kit's popover adds around the panel (its
 * padding, border and gap from the trigger), kept clear of the window too.
 *
 * @internal
 */
export function roomBeside(
  anchor: Element | null,
  cap: number,
  inset = 0
): number {
  if (!anchor) return cap;
  const { top, bottom } = anchor.getBoundingClientRect();
  const room = Math.max(top, window.innerHeight - bottom);
  return Math.max(
    MIN_PANEL_HEIGHT,
    Math.min(cap, room - WINDOW_MARGIN - inset)
  );
}

/** The room a panel wants beside its trigger before it looks at the other side. */
const COMFORTABLE_HEIGHT = 320;

/**
 * The side a panel opens on: under its trigger, or over it when there is
 * little room below and more above. Read once as the panel opens, so it stays
 * on its side while its content grows.
 *
 * @internal
 */
export function openingSide(anchor: Element | null): "top" | "bottom" {
  if (!anchor) return "bottom";
  const { top, bottom } = anchor.getBoundingClientRect();
  const below = window.innerHeight - bottom;
  return below < COMFORTABLE_HEIGHT && top > below ? "top" : "bottom";
}
