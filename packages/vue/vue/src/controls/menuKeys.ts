/** Keyboard and first focus for a library menu that brings neither. */
import { focusedElement, isComposingKey } from "@adapttable/core/binding";
const ENABLED_ITEM = '[role="menuitem"]:not([aria-disabled="true"])';

/** The enabled items that belong to this menu itself, not to a submenu. */
function itemsOf(menu: Element): HTMLElement[] {
  return [...menu.querySelectorAll<HTMLElement>(ENABLED_ITEM)].filter(
    (item) => item.closest('[role="menu"]') === menu
  );
}

/** The menu element from its template ref: the element, or a component's root. @public */
export function menuHost(instance: unknown): HTMLElement | null {
  if (!instance || typeof instance !== "object") return null;
  const host = "$el" in instance ? instance.$el : instance;
  return host instanceof HTMLElement ? host : null;
}

/**
 * Moves focus to the first enabled item when focus is still on the page or on
 * the control that opened the menu, and leaves it alone once the reader has
 * moved it somewhere of their own.
 *
 * @public
 */
export function focusFirstMenuItem(menu: HTMLElement): void {
  const focused = focusedElement(menu.ownerDocument);
  if (
    focused &&
    focused !== menu.ownerDocument.body &&
    !focused.matches("[data-adapttable-part]")
  )
    return;
  itemsOf(menu)[0]?.focus({ preventScroll: true });
}

/**
 * The standard menu keys: Arrow Up and Down wrap, Home and End jump, and an
 * activating key clicks the focused item, the one path a pointer press also
 * takes.
 *
 * @param event - The key pressed inside the menu.
 * @param activates - The keys that activate; Space unless said otherwise, for
 *   a menu that answers Enter itself.
 * @returns Whether the key was handled.
 *
 * @public
 */
export function menuListKey(
  event: KeyboardEvent,
  activates: (key: string) => boolean = (key) => key === " "
): boolean {
  if (event.defaultPrevented || isComposingKey(event)) return false;
  const { key, target } = event;
  if (!(target instanceof HTMLElement)) return false;
  const menu = target.closest('[role="menu"]');
  if (!menu) return false;
  const items = itemsOf(menu);
  const last = items.length - 1;
  if (last < 0) return false;
  const index = items.indexOf(target);
  let next: HTMLElement | undefined;
  if (key === "ArrowDown") next = items[index === last ? 0 : index + 1];
  else if (key === "ArrowUp") next = items[index > 0 ? index - 1 : last];
  else if (key === "Home") next = items[0];
  else if (key === "End") next = items[last];
  else if (index >= 0 && activates(key)) {
    event.preventDefault();
    items[index]?.click();
    return true;
  } else return false;
  event.preventDefault();
  next?.focus({ preventScroll: true });
  return true;
}

/**
 * A template ref that moves focus into a menu once, when its list first
 * appears. A ref given inline is called again on every render, so the host
 * seen last is remembered and only a new list takes focus.
 *
 * @param schedule - Runs work after the next update.
 * @param isCurrent - Whether the menu's session still holds.
 * @param whenDrawn - Runs its work once the list is drawn; at once by default.
 * @returns The ref of the menu.
 *
 * @public
 */
export function focusMenuOnOpen(
  schedule: (run: () => void) => void,
  isCurrent: () => boolean = () => true,
  whenDrawn: (host: HTMLElement, run: () => void) => void = (_host, run) =>
    run()
): (instance: unknown) => void {
  let seen: HTMLElement | null = null;
  return (instance) => {
    const host = menuHost(instance);
    if (host === seen) return;
    seen = host;
    if (!host) return;
    schedule(() =>
      whenDrawn(host, () => {
        if (host.isConnected && isCurrent()) focusFirstMenuItem(host);
      })
    );
  };
}
