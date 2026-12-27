import { assertInInjectionContext, DestroyRef, inject } from "@angular/core";

/**
 * Close what is open when the page is pressed outside it, until the caller is
 * destroyed.
 *
 * @param root - The open element, or `undefined` while it is not drawn.
 * @param close - Called for a press outside it.
 *
 * @public
 */
export function injectOutsidePress(
  root: () => HTMLElement | undefined,
  close: () => void
): void {
  assertInInjectionContext(injectOutsidePress);
  const pressed = (event: MouseEvent): void => {
    const open = root();
    // In a shadow root the page sees the host as the target.
    if (!open || !event.composedPath().includes(open)) close();
  };
  document.addEventListener("mousedown", pressed, true);
  inject(DestroyRef).onDestroy(() => {
    document.removeEventListener("mousedown", pressed, true);
  });
}

/**
 * Close what is open on Escape, which goes no further: what is open around it
 * stays open.
 *
 * @param event - The Escape key press.
 * @param close - Closes what is open.
 *
 * @public
 */
export function closeOnEscape(event: Event, close: () => void): void {
  event.preventDefault();
  event.stopPropagation();
  close();
}
