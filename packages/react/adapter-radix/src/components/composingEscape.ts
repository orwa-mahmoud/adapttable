/**
 * Radix closes an overlay on every Escape. One that drops a word an input
 * method composes belongs to the field, so the overlay around it stays.
 */
export function keepOnComposingEscape(event: KeyboardEvent): void {
  if (event.isComposing) event.preventDefault();
}
