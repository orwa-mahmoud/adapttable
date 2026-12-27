import { isComposingKey } from "@adapttable/vue/adapter";
/**
 * Vuestic UI's dropdown cancels every Escape that reaches its content or its
 * anchor while it is open, even when the table owns the open state. The table
 * reads a cancelled Escape as one an inner control handled, so it records the
 * Escapes no control had handled when they reached the dropdown.
 */
const reachedDropdownUnhandled = new WeakSet<Event>();

/**
 * On the table's content, before the dropdown's listener: an Escape an IME
 * composition owns goes no further, so the dropdown cannot cancel it, and an
 * Escape no control handled is recorded.
 */
export function guardContentEscape(event: Event): void {
  if (
    event instanceof KeyboardEvent &&
    event.key === "Escape" &&
    isComposingKey(event)
  ) {
    event.stopPropagation();
    return;
  }
  noteUnhandledEscape(event);
}

/** Records an Escape that no control had handled yet. */
export function noteUnhandledEscape(event: Event): void {
  if (
    event instanceof KeyboardEvent &&
    event.key === "Escape" &&
    !event.defaultPrevented
  )
    reachedDropdownUnhandled.add(event);
}

/**
 * Whether a control inside the table's popup handled this key: the dropdown's
 * own cancellation of an Escape does not count.
 */
export function handledInside(event: KeyboardEvent): boolean {
  return event.defaultPrevented && !reachedDropdownUnhandled.has(event);
}

/**
 * Guards the dropdown's floating element, which is the table's own content
 * root: Vuestic UI's Escape listener sits on it, so the guard runs on the root
 * itself when it is the target, or else on the root's child on the event's
 * path, after the controls inside have handled the key and before the
 * dropdown sees it. Returns the cleanup.
 */
export function guardDropdownContent(floating: Element): () => void {
  let pending: EventTarget | null = null;
  const settle = () => {
    pending?.removeEventListener("keydown", guardContentEscape);
    pending = null;
  };
  const capture = (event: Event) => {
    settle();
    if (!(event instanceof KeyboardEvent) || event.key !== "Escape") return;
    if (event.target === floating) {
      guardContentEscape(event);
      return;
    }
    const path = event.composedPath();
    const child = path[path.indexOf(floating) - 1];
    if (!child) return;
    pending = child;
    child.addEventListener("keydown", guardContentEscape, { once: true });
  };
  floating.addEventListener("keydown", capture, true);
  return () => {
    settle();
    floating.removeEventListener("keydown", capture, true);
  };
}
