/**
 * Close what is open when the page is pressed outside it.
 *
 * @param root - The open element, or `undefined` while it is not drawn.
 * @param close - Called for a press outside it.
 * @returns Stops listening.
 *
 * @public
 */
export function onOutsidePress(
  root: () => HTMLElement | undefined,
  close: () => void
): () => void {
  const pressed = (event: MouseEvent): void => {
    if (!root()?.contains(event.target as Node)) close();
  };
  document.addEventListener("mousedown", pressed, true);
  return () => {
    document.removeEventListener("mousedown", pressed, true);
  };
}
