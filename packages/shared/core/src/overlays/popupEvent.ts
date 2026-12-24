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
