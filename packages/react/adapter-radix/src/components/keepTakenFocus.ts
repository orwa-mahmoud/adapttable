import { focusWasDropped } from "@adapttable/react/adapter";
import type { PointerEvent } from "react";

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

/**
 * A Radix menu takes the focus as the pointer crosses its items, also while it
 * fades out. These keep a closed menu's items from it.
 *
 * @param open - Whether the menu is open.
 * @returns The handlers each item takes.
 */
export function pointerWhileOpen(open: boolean) {
  const onlyOpen = (event: PointerEvent): void => {
    if (!open) event.preventDefault();
  };
  return { onPointerMove: onlyOpen, onPointerLeave: onlyOpen };
}
