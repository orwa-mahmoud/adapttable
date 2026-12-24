import { isComposingKey } from "@adapttable/react/adapter";

/**
 * Radix closes an overlay on every Escape. One that drops a word an input
 * method composes belongs to the field, so the overlay around it stays.
 */
export function keepOnComposingEscape(event: KeyboardEvent): void {
  if (isComposingKey(event)) event.preventDefault();
}
