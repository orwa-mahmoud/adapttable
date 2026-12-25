import { focusWasDropped } from "@adapttable/react/adapter";

/**
 * Radix focuses a menu's trigger each time the menu goes. This keeps it from a
 * focus somebody has taken by then, such as a dialog the choice opened.
 *
 * @param event - What the menu's content reports as it goes.
 * @param trigger - The menu's trigger.
 */
export function keepTakenFocus(
  event: Event,
  trigger: HTMLElement | null
): void {
  if (trigger && !focusWasDropped(trigger)) event.preventDefault();
}
