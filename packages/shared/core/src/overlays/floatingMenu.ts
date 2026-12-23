/**
 * The floating list of a native `<details>` menu.
 *
 * A disclosure's content opens in the flow, so inside a table row it stretches
 * the row. Its list goes to the browser's top layer instead, where no scroll
 * box clips it and no pinned cell covers it, and stays beside its trigger
 * while the page scrolls or resizes.
 */

/**
 * Puts an open list beside its trigger.
 *
 * @public
 */
export type PlaceFloatingMenu = (
  list: HTMLElement,
  trigger: HTMLElement,
  dir: "ltr" | "rtl"
) => void;

/**
 * The list of a native menu: one action above the other, out of the flow.
 *
 * @public
 */
export const FLOATING_MENU_STYLE = {
  position: "fixed",
  margin: 0,
  display: "flex",
  flexDirection: "column",
  overflowY: "auto",
} as const;

/**
 * Float the list of an open `<details>` menu until it closes: a press outside
 * the menu closes it.
 *
 * @param menu - The open menu.
 * @param list - Its list of actions.
 * @param place - The kit's placement.
 * @returns Ends it. Call it when the menu has closed or left the page.
 *
 * @public
 */
export function floatMenu(
  menu: HTMLDetailsElement,
  list: HTMLElement,
  place: PlaceFloatingMenu
): () => void {
  const doc = menu.ownerDocument;
  const view = doc.defaultView;
  const trigger = menu.querySelector("summary") ?? menu;
  const dir =
    view?.getComputedStyle(trigger).direction === "rtl" ? "rtl" : "ltr";
  // A browser without the top layer keeps the fixed list above the table.
  const layered = typeof list.showPopover === "function";
  if (layered) {
    list.setAttribute("popover", "manual");
    list.showPopover();
  } else {
    list.style.zIndex = "10050";
  }
  const follow = (): void => {
    place(list, trigger, dir);
  };
  const press = (event: Event): void => {
    if (!event.composedPath().includes(menu)) menu.open = false;
  };
  follow();
  view?.addEventListener("resize", follow);
  view?.addEventListener("scroll", follow, true);
  doc.addEventListener("pointerdown", press, true);
  return () => {
    view?.removeEventListener("resize", follow);
    view?.removeEventListener("scroll", follow, true);
    doc.removeEventListener("pointerdown", press, true);
    if (layered) list.removeAttribute("popover");
  };
}

/**
 * Open a menu at a pointer position, moved back inside the window where it
 * would run past an edge. The menu's own style makes it `position: fixed`.
 *
 * @param menu - The menu element, already on the page.
 * @param at - The pointer position, counted from the window's top left corner.
 *
 * @public
 */
export function placeMenuAtPoint(
  menu: HTMLElement,
  at: { readonly x: number; readonly y: number }
): void {
  const view = menu.ownerDocument.defaultView;
  if (!view) return;
  const box = menu.getBoundingClientRect();
  const left = Math.max(0, Math.min(at.x, view.innerWidth - box.width));
  const top = Math.max(0, Math.min(at.y, view.innerHeight - box.height));
  menu.style.left = `${String(left)}px`;
  menu.style.top = `${String(top)}px`;
}
