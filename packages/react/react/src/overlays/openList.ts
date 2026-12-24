/**
 * A list a kit opened from a field inside an overlay: a select's choices, an
 * autocomplete's suggestions. While it is open it is the innermost layer, so
 * an Escape pressed in it, or in its field, closes the list alone.
 */

/** An open list, or the field that opened it, as the kits mark them. */
const OPEN_LIST = [
  '[role="listbox"]',
  '[role="combobox"][aria-expanded="true"]',
  // Mantine names the state in a data attribute.
  '[aria-haspopup="listbox"][data-expanded]',
].join(",");

/**
 * Whether a key pressed on `target` belongs to an open list. Ask in the
 * capture phase: the list may be gone once its own library has heard the key.
 */
export function inOpenList(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(OPEN_LIST) !== null;
}

/**
 * Leave an Escape to the open list it was pressed in: the event reaches the
 * document's own listeners as already answered. Call it before those
 * listeners are added.
 *
 * @returns Stops listening.
 */
export function leaveEscapeToOpenList(): () => void {
  let taken: Event | undefined;
  const note = (event: KeyboardEvent): void => {
    taken =
      event.key === "Escape" && inOpenList(event.target) ? event : undefined;
  };
  const answer = (event: KeyboardEvent): void => {
    if (event === taken) event.preventDefault();
  };
  globalThis.addEventListener("keydown", note, true);
  document.addEventListener("keydown", answer);
  return () => {
    globalThis.removeEventListener("keydown", note, true);
    document.removeEventListener("keydown", answer);
  };
}
