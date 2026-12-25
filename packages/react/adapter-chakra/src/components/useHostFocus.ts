import { type FocusEvent, useCallback, useRef } from "react";

/** How long a closing Chakra menu may still focus its trigger. */
const CLOSING_MS = 100;

/** What {@link useHostFocus} hands a menu. */
export interface HostFocus {
  /** Runs what was chosen in the menu. */
  readonly run: (action: () => void) => void;
  /** Goes on the menu's trigger. */
  readonly onFocus: (event: FocusEvent<HTMLElement>) => void;
}

/**
 * Chakra focuses a menu's trigger each time the menu closes, whoever holds the
 * focus by then, and has no setting for it. After a choice, the trigger hands
 * the focus back to what the choice opened outside the menu.
 */
export function useHostFocus(): HostFocus {
  const closing = useRef(false);
  const run = useCallback((action: () => void) => {
    closing.current = true;
    setTimeout(() => {
      closing.current = false;
    }, CLOSING_MS);
    action();
  }, []);
  const onFocus = useCallback((event: FocusEvent<HTMLElement>) => {
    const holder = event.relatedTarget;
    if (!closing.current || !(holder instanceof HTMLElement)) return;
    if (!holder.closest('[role="menu"]')) holder.focus();
  }, []);
  return { run, onFocus };
}
