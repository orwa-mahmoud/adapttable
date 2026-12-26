/**
 * Hand focus back to the control an overlay was opened from. The rule for
 * whether somebody has taken it, and the timing of `restoreFocusSoon`, live in
 * core.
 */
import { focusWasDropped } from "@adapttable/core/binding";
import type { RefObject } from "react";

export { focusWasDropped, restoreFocusSoon } from "@adapttable/core/binding";

/**
 * When to look, in milliseconds: at once, then while a menu animates out or a
 * row that moved is drawn in its new place.
 */
const CHECKS = [0, 100, 350, 700];

/**
 * Focus a menu's trigger once the menu has gone, unless somebody has taken the
 * focus: a dialog the choice opened, a field of the host's.
 *
 * @param triggerRef - The trigger, read at each look: it may be drawn anew.
 *
 * @public
 */
export function returnFocus(triggerRef: RefObject<HTMLElement | null>): void {
  const look = (): void => {
    const trigger = triggerRef.current;
    if (trigger && focusWasDropped(trigger)) trigger.focus();
  };
  for (const delay of CHECKS) setTimeout(look, delay);
}
