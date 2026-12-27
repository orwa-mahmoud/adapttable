/** The keyboard stays in the pager when a page button turns itself off. */
import { keepPagerFocus } from "@adapttable/core/binding";
import { afterNextRender, type Injector } from "@angular/core";

import { focusedElement } from "./focusedElement";

/**
 * Go to a page, and keep the focus among the page buttons once it is drawn:
 * "next" is disabled on the last page, and gives up the focus it was pressed
 * with. What holds the focus is read before the page is asked for, because the
 * browser takes it off a button as that button is disabled.
 *
 * @param goTo - Asks for a page.
 * @param injector - The table's injector, whose next drawing is waited for.
 * @returns `goTo`, keeping the focus.
 */
export function keepingPagerFocus(
  goTo: (page: number) => void,
  injector: Injector
): (page: number) => void {
  return (page) => {
    const held = focusedElement();
    goTo(page);
    afterNextRender(
      () => {
        keepPagerFocus(held);
      },
      { injector }
    );
  };
}
