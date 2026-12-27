/** Whether a closing menu may hand the focus back to its trigger. */
import { focusedElement, focusWasDropped } from "@adapttable/core/binding";

/**
 * Whether somebody holds the focus as a menu closes: a dialog or a field that
 * what was chosen in the menu opened. The trigger then leaves it there.
 *
 * @param trigger - The menu's trigger, or the element around it.
 * @param closing - The menu itself: a focus still inside it goes with it.
 * @returns Whether the focus is somebody's.
 *
 * @public
 */
export function focusWasTaken(
  trigger: Element | null | undefined,
  closing: EventTarget | null | undefined
): boolean {
  if (!trigger || focusWasDropped(trigger)) return false;
  return !(closing instanceof Element && closing.contains(focusedElement()));
}

/**
 * Answers a library's "close auto focus" event: the trigger gets the focus once
 * the menu has gone, unless somebody holds it by then.
 *
 * @param event - What the library's menu reports as it goes.
 * @param trigger - The menu's trigger.
 *
 * @public
 */
export function returnMenuFocus(
  event: Event,
  trigger: HTMLElement | null | undefined
): void {
  event.preventDefault();
  const closing = event.target;
  setTimeout(() => {
    if (trigger?.isConnected && !focusWasTaken(trigger, closing))
      trigger.focus();
  }, 0);
}
