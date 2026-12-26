/** Where a card lines up with its trigger: the trigger's end edge. */
export interface PopoverEndAlignment {
  /** The element the card opens from. */
  readonly anchor: HTMLElement;
  /** The writing direction, which decides which edge is the end. */
  readonly dir: "ltr" | "rtl" | undefined;
}

/** Whether ngx-bootstrap placed the pane above or below its trigger. */
function placedVertically(pane: HTMLElement): boolean {
  return /\b(?:bs-popover-(?:top|bottom)|dropdown-menu)\b/.test(pane.className);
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

/**
 * Fit an open pane now and whenever it, the page or the window moves. The
 * returned function stops following and clears the shift.
 */
export function followBootstrapPane(
  pane: HTMLElement,
  align: PopoverEndAlignment
): () => void {
  const viewport = pane.ownerDocument.defaultView;
  const fit = () => fitBootstrapPopoverHorizontally(pane, align);
  fit();
  const resize =
    typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit);
  resize?.observe(pane);
  // ngx-bootstrap can write a new native transform without resizing: on the
  // pane, or on the container it draws a dropdown in.
  const placed = pane.closest<HTMLElement>("bs-dropdown-container") ?? pane;
  let nativeTransform = placed.style.transform;
  const placement = new MutationObserver(() => {
    if (placed.style.transform === nativeTransform) return;
    nativeTransform = placed.style.transform;
    fit();
  });
  placement.observe(placed, { attributes: true, attributeFilter: ["style"] });
  viewport?.addEventListener("resize", fit);
  viewport?.addEventListener("scroll", fit, true);
  return () => {
    resize?.disconnect();
    placement.disconnect();
    viewport?.removeEventListener("resize", fit);
    viewport?.removeEventListener("scroll", fit, true);
    pane.style.translate = "";
  };
}

/** The writing direction an element is laid out in. */
export function directionOf(element: HTMLElement): "ltr" | "rtl" {
  const view = element.ownerDocument.defaultView;
  return view?.getComputedStyle(element).direction === "rtl" ? "rtl" : "ltr";
}
