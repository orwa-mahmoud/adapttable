/** Escape and a Taiga list that is open over the field it was pressed in. */

/**
 * Whether an Escape belongs to the open list of the field it was pressed in.
 * Where the browser has a `CloseWatcher`, Taiga closes the list with it after
 * every key listener has run, so a layer around the field leaves that Escape
 * to the list.
 *
 * @param event - The key pressed.
 * @returns True for an Escape that closes a list.
 */
export function closesOpenList(event: KeyboardEvent): boolean {
  return (
    event.key === "Escape" &&
    event.target instanceof Element &&
    event.target.closest('[role="combobox"][aria-expanded="true"]') !== null
  );
}
