import { isComposingKey } from "@adapttable/vue/adapter";
const ENABLED_ITEM = ".dropdown-item:not(.disabled):not(:disabled)";

/** The enabled items of a BootstrapVue Next dropdown menu, in document order. */
function itemsOf(menu: Element): HTMLElement[] {
  return [...menu.querySelectorAll<HTMLElement>(ENABLED_ITEM)];
}

/** The menu list a dropdown with this id draws, once it is in the document. */
export function menuElement(
  owner: Document | null | undefined,
  id: string
): HTMLElement | null {
  return owner?.getElementById(`${id}-menu`) ?? null;
}

/**
 * Moves focus to the first enabled item when focus is still on the page or on
 * the control that opened the menu, and leaves it alone once the user has
 * moved it somewhere of their own.
 */
export function focusFirstItem(menu: HTMLElement): void {
  const focused = menu.ownerDocument.activeElement;
  if (
    focused &&
    focused !== menu.ownerDocument.body &&
    !focused.matches("[data-adapttable-part]")
  )
    return;
  itemsOf(menu)[0]?.focus({ preventScroll: true });
}

/** The item a key moves to, when the table rather than the kit moves it. */
function ownTarget(
  key: string,
  items: readonly HTMLElement[],
  focused: Element | null
): HTMLElement | undefined {
  if (key === "Home") return items[0];
  if (key === "End") return items.at(-1);
  // The kit stops at either end of the list; the table wraps around.
  const index = focused instanceof HTMLElement ? items.indexOf(focused) : -1;
  if (key === "ArrowDown" && index !== -1 && index === items.length - 1)
    return items[0];
  if (key === "ArrowUp" && index === 0) return items.at(-1);
  return undefined;
}

/**
 * The element Escape is decided on: the nested menu the key came from, or
 * the element it was pressed on. Its own handlers run first.
 */
function escapeOwner(
  menu: HTMLElement,
  target: EventTarget | null
): { readonly owner: HTMLElement; readonly nested: boolean } {
  if (!(target instanceof HTMLElement)) return { owner: menu, nested: false };
  const nearest = target.closest<HTMLElement>('[role="menu"]');
  if (nearest && nearest !== menu && menu.contains(nearest))
    return { owner: nearest, nested: true };
  return { owner: target, nested: false };
}

/**
 * BootstrapVue Next's dropdown moves between items with the arrow keys and
 * closes itself on Escape, returning focus to its own toggle. The table adds
 * Home and End, wraps the arrows at either end, and takes Escape for itself,
 * so the surface that opened the menu decides where focus returns. Escape is
 * decided where it was pressed, after that element's own handlers: one that
 * an inner control already handled, one an input method is composing, and
 * one from a nested menu stay where they are, and none reaches the dropdown.
 * Returns the function that removes the listener.
 */
export function ownMenuKeys(
  menu: HTMLElement,
  onEscape: (event: KeyboardEvent) => void,
  deciding?: (pressing: boolean) => void
): () => void {
  // The kit hides on Escape from a listener of its own on the list, which
  // runs before this one; the page hears the key first and marks the press
  // as the table's to decide.
  const page = menu.ownerDocument;
  const mark = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    if (!(event.target instanceof Node) || !menu.contains(event.target)) return;
    deciding?.(true);
    queueMicrotask(() => deciding?.(false));
  };
  page.addEventListener("keydown", mark, true);
  const listener = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      const { owner, nested } = escapeOwner(menu, event.target);
      owner.addEventListener(
        "keydown",
        (pressed: KeyboardEvent) => {
          pressed.stopPropagation();
          if (nested || pressed.defaultPrevented || isComposingKey(pressed))
            return;
          pressed.preventDefault();
          onEscape(pressed);
        },
        { once: true }
      );
      return;
    }
    if (event.defaultPrevented || isComposingKey(event)) return;
    const next = ownTarget(
      event.key,
      itemsOf(menu),
      menu.ownerDocument.activeElement
    );
    if (!next) return;
    event.preventDefault();
    event.stopPropagation();
    next.focus({ preventScroll: true });
  };
  menu.addEventListener("keydown", listener, true);
  return () => {
    page.removeEventListener("keydown", mark, true);
    menu.removeEventListener("keydown", listener, true);
  };
}

/** The keys of one menu list at a time, taken once per list. */
export interface MenuKeys {
  /** Takes the list's keys; a list already held is left as it is. */
  readonly take: (
    menu: HTMLElement,
    onEscape: (event: KeyboardEvent) => void
  ) => void;
  /** Gives the held list's keys back to the kit. */
  readonly release: () => void;
  /** Whether a list's keys are held, so Escape is the table's to decide. */
  readonly holding: () => boolean;
  /** Whether the held list is deciding an Escape press right now. */
  readonly decidingEscape: () => boolean;
}

/**
 * A menu's list can first exist at the kit's `show` or only at its `shown`,
 * and a reopened menu draws a new list; this holds the current one's keys.
 */
export function menuKeys(): MenuKeys {
  let held: HTMLElement | null = null;
  let releaseHeld: (() => void) | undefined;
  let deciding = false;
  const release = () => {
    releaseHeld?.();
    releaseHeld = undefined;
    held = null;
  };
  return {
    take: (menu, onEscape) => {
      if (menu === held) return;
      release();
      held = menu;
      releaseHeld = ownMenuKeys(menu, onEscape, (pressing) => {
        deciding = pressing;
      });
    },
    release,
    holding: () => held !== null,
    decidingEscape: () => held !== null && deciding,
  };
}
