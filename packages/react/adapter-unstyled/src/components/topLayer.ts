/**
 * Lifts an element into the browser's top layer, over every z-index and over
 * the menus and header filters that float there already. What holds the focus
 * inside it keeps it. A browser without the top layer keeps the element's own
 * z-index.
 *
 * @param element - An element on the page, `position: fixed` by its own style.
 */
export function raiseToTopLayer(element: HTMLElement): void {
  if (typeof element.showPopover !== "function") return;
  const held = document.activeElement;
  element.setAttribute("popover", "manual");
  element.showPopover();
  if (held instanceof HTMLElement && element.contains(held)) held.focus();
}
