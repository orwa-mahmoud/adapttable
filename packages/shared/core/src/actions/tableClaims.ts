/**
 * Which table of a page answers a key pressed on the page. A page can hold
 * several tables, and a row can hold a table of its own.
 */

import { TABLE_ROOT } from "../layout/ownElements";

/** The tables that answer one shortcut, while they do. */
export interface TableClaims {
  /**
   * Answer the shortcut from now on.
   *
   * @param root - Reads the table's root element.
   * @returns Stops answering.
   */
  readonly join: (root: () => Element | null) => () => void;
  /**
   * The innermost answering table around an element.
   *
   * @param target - Where the key was pressed.
   * @returns The table's root, or `null` outside all of them.
   */
  readonly holder: (target: unknown) => Element | null;
}

/**
 * Create the claims on one shortcut.
 *
 * @returns The claims, none held.
 */
export function createTableClaims(): TableClaims {
  const roots = new Set<() => Element | null>();
  return {
    join(root) {
      roots.add(root);
      return () => {
        roots.delete(root);
      };
    },
    holder(target) {
      const claimed = new Set(Array.from(roots, (root) => root()));
      let table = target instanceof Element ? target.closest(TABLE_ROOT) : null;
      while (table && !claimed.has(table))
        table = table.parentElement?.closest(TABLE_ROOT) ?? null;
      return table;
    },
  };
}

/**
 * Where an event started. A listener on the page is told the host of a shadow
 * root, not the element inside it.
 *
 * @param event - The event, while it is being dispatched.
 * @returns The element it started on.
 *
 * @internal
 */
export function eventOrigin(event: Event): EventTarget | null {
  return event.composedPath()[0] ?? event.target;
}

/**
 * A key press as a handler reads it, on the element it really started on.
 *
 * @param event - The event, while it is being dispatched.
 * @returns The key, its modifiers and its target.
 */
export function keyPressOf(event: KeyboardEvent): {
  readonly key: string;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
  readonly shiftKey: boolean;
  readonly target: EventTarget | null;
  readonly preventDefault: () => void;
} {
  const { key, ctrlKey, metaKey, altKey, shiftKey } = event;
  return {
    key,
    ctrlKey,
    metaKey,
    altKey,
    shiftKey,
    target: eventOrigin(event),
    preventDefault: () => {
      event.preventDefault();
    },
  };
}
