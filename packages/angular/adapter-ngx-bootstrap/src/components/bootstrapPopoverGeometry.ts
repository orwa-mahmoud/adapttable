/** Where a card lines up with its trigger: the trigger's end edge. */
export interface PopoverEndAlignment {
  /** The element the card opens from. */
  readonly anchor: HTMLElement;
  /** The writing direction, which decides which edge is the end. */
  readonly dir: "ltr" | "rtl" | undefined;
}

/** Whether ngx-bootstrap placed the pane above or below its trigger. */
function placedVertically(pane: HTMLElement): boolean {
  return /\bbs-popover-(?:top|bottom)\b/.test(pane.className);
}

/**
 * Keep the native popover's measured box within the viewport in either
 * direction. Given an alignment, a pane above or below its trigger lines its
 * end edge up with the trigger's first, as the kit's own end-aligned menus do.
 */
export function fitBootstrapPopoverHorizontally(
  pane: HTMLElement,
  align?: PopoverEndAlignment
): void {
  const viewport = pane.ownerDocument.defaultView;
  if (!viewport) return;
  const width =
    pane.ownerDocument.documentElement.clientWidth || viewport.innerWidth;
  const maximum = `${Math.max(0, width - 16)}px`;
  if (pane.style.maxWidth !== maximum) pane.style.maxWidth = maximum;
  const rect = pane.getBoundingClientRect();
  const currentShift = Number.parseFloat(pane.style.translate) || 0;
  const left = rect.left - currentShift;
  const right = rect.right - currentShift;
  let shift = 0;
  if (align && placedVertically(pane)) {
    const anchor = align.anchor.getBoundingClientRect();
    shift = align.dir === "rtl" ? anchor.left - left : anchor.right - right;
  }
  if (left + shift < 8) shift = 8 - left;
  else if (right + shift > width - 8) shift = width - 8 - right;
  // Whole pixels: a fractional shift can clip the card's last pixel column.
  const whole = Math.round(shift);
  const next = whole === 0 ? "" : `${whole}px`;
  if (pane.style.translate !== next) pane.style.translate = next;
}
