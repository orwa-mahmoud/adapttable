// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
import { eventOrigin } from "@adapttable/angular/adapter";
import { effect } from "@angular/core";

/**
 * Close an open menu when the keyboard activates something outside it. Enter
 * clicks with no press before, and ngx-bootstrap closes on a press.
 *
 * @param open - Whether the menu shows.
 * @param inside - What belongs to the menu: its button and its panel.
 * @param close - Closes the menu.
 */
export function closeOnKeyboardClick(
  open: () => boolean,
  inside: () => readonly (Element | null | undefined)[],
  close: () => void
): void {
  effect((onCleanup) => {
    if (!open()) return;
    const clicked = (event: MouseEvent): void => {
      const target = eventOrigin(event);
      if (
        event.detail !== 0 ||
        !(target instanceof Node) ||
        !target.isConnected
      )
        return;
      if (!inside().some((element) => element?.contains(target))) close();
    };
    document.addEventListener("click", clicked);
    onCleanup(() => {
      document.removeEventListener("click", clicked);
    });
  });
}
