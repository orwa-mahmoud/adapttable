/** The keyboard comes back to the button that prints. */
import { focusWasDropped } from "@adapttable/core/binding";

import { focusedElement } from "./focusedElement";

/** When to look, in milliseconds: at once, then once the print frame is gone. */
const CHECKS = [0, 100, 350, 700];

/**
 * Print, and give the focus back to the button pressed: printing goes through
 * a frame that takes the focus and leaves with it. Focus that somebody has
 * put elsewhere is left alone.
 *
 * @param onPrint - Prints.
 * @returns `onPrint`, giving the focus back.
 */
export function keepingPrintFocus(
  onPrint: (() => void) | undefined
): (() => void) | undefined {
  if (!onPrint) return undefined;
  return () => {
    const pressed = focusedElement();
    onPrint();
    if (!(pressed instanceof HTMLElement) || pressed === document.body) return;
    for (const delay of CHECKS) {
      setTimeout(() => {
        if (pressed.isConnected && focusWasDropped(pressed)) pressed.focus();
      }, delay);
    }
  };
}
