/**
 * The keyboard of a menu whose surface has none of its own.
 *
 * Most kits open a context menu in their own menu primitive, which places
 * focus, walks the arrows and answers Escape. A kit that draws the menu in a
 * plain element or in a popover has no such keyboard, so it takes this one.
 */
import { focusedElement } from "@adapttable/core/binding";
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
  useEffect,
  useRef,
} from "react";

const ENABLED_ENTRY =
  '[role="menuitem"]:not(:disabled):not([aria-disabled="true"])';

/** What {@link useMenuKeyboard} gives the menu element. @public */
export interface MenuKeyboard {
  /** Goes on the `role="menu"` element. */
  readonly ref: RefObject<HTMLDivElement | null>;
  /** Goes on the same element. */
  readonly onKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void;
}

/**
 * Focus the first enabled entry when the menu is drawn, or the menu itself
 * when it has none, walk the entries with the arrows, Home and End, and close
 * on Escape and on Tab. Call it in the component that mounts with the menu
 * element, so focus moves once for each opening. The menu element takes
 * `tabIndex={-1}`.
 *
 * @param onClose - Closes the menu.
 * @returns The ref and the key handler of the menu element.
 *
 * @public
 */
export function useMenuKeyboard(onClose: () => void): MenuKeyboard {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const entry = entriesOf(ref.current)[0] ?? ref.current;
    entry?.focus({ preventScroll: true });
  }, []);
  const onKeyDown = (event: ReactKeyboardEvent<HTMLElement>): void => {
    // Tab leaves the menu, so the menu goes; focus returns to where it was
    // opened from instead of moving on inside a portal.
    if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }
    const entries = entriesOf(ref.current);
    const next = nextEntry(event.key, entries);
    if (!next) return;
    event.preventDefault();
    next.focus();
  };
  return { ref, onKeyDown };
}

function entriesOf(menu: HTMLElement | null): HTMLElement[] {
  return [...(menu?.querySelectorAll<HTMLElement>(ENABLED_ENTRY) ?? [])];
}

function nextEntry(
  key: string,
  entries: readonly HTMLElement[]
): HTMLElement | undefined {
  const current = entries.findIndex(
    (entry) => entry === focusedElement(entry.ownerDocument)
  );
  switch (key) {
    case "ArrowDown":
      return entries[(current + 1) % entries.length];
    case "ArrowUp":
      return entries.at(current > 0 ? current - 1 : -1);
    case "Home":
      return entries[0];
    case "End":
      return entries.at(-1);
    default:
      return undefined;
  }
}
