/** What opens over a table and answers its own clicks and keys. */
const POPUPS =
  "dialog,[role='dialog'],[role='alertdialog'],[role='menu'],[role='listbox']";

/**
 * Whether an event that reached an element comes from a popup opened there:
 * one drawn inside the element, or one drawn elsewhere on the page whose
 * events a component passes on to where it was rendered. Such an event is the
 * popup's own: it sorts, selects, opens, drags and moves nothing around it.
 *
 * An element that stands in a popup itself, such as a table in a dialog,
 * keeps its own events.
 *
 * @param element - The element that hears the event: its `currentTarget`.
 * @param target - Where the event started: its `target`.
 * @returns Whether the event belongs to a popup.
 *
 * @public
 */
export function isFromPopup(element: unknown, target: unknown): boolean {
  if (typeof Element === "undefined") return false;
  if (!(element instanceof Element) || !(target instanceof Node)) return false;
  if (!element.contains(target)) return true;
  const from = target instanceof Element ? target : target.parentElement;
  const popup = from?.closest(POPUPS) ?? null;
  return popup !== null && popup !== element && element.contains(popup);
}

/**
 * Whether a key was pressed in a popup that does not hold the table: one drawn
 * inside the table, or put elsewhere on the page. It answers its own keys.
 *
 * @param root - The table's root.
 * @param target - Where the key was pressed.
 * @returns Whether the key belongs to such a popup.
 *
 * @internal
 */
export function isFromOtherPopup(root: Element, target: unknown): boolean {
  if (!(target instanceof Node)) return false;
  let around: Element | null = root;
  while (around && !around.contains(target)) around = around.parentElement;
  return isFromPopup(around, target);
}

/**
 * Whether an element stands in something a table draws, wherever on the page:
 * its filters panel, its Columns menu.
 *
 * @param target - The element to ask about.
 * @returns Whether a table drew what is around it.
 *
 * @internal
 */
export function isInTablePart(target: unknown): boolean {
  if (!(target instanceof Element)) return false;
  return (
    target.closest("[data-adapttable-part]") !== null ||
    target.closest(POPUPS)?.querySelector("[data-adapttable-part]") != null
  );
}
