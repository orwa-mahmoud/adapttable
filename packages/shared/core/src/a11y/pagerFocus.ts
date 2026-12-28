/**
 * Where focus goes when a page button turns itself off.
 *
 * "Next" is disabled on the last page and "Previous" on the first, so the
 * press that gets there disables the button that holds focus. A disabled
 * control gives focus up to the document, and the next Tab starts from the
 * top of the page.
 */
import { focusedElement } from "../utils/focusedElement";

const OFF = ':disabled,[aria-disabled="true"]';
const CURRENT_PAGE = '[aria-current="page"],[aria-current="true"]';

/** How far above a page button the row that holds every page button may be. */
const LEVELS = 5;

/**
 * Move focus from a page button that is now disabled to the current page's
 * button. Keep what holds focus as the page is asked for, and call this once
 * the new page is drawn: by then the browser may have taken the focus off the
 * button. Focus that is somewhere else is left alone.
 *
 * @param held - What held focus when the page was asked for.
 * @returns Whether the current page took the focus.
 *
 * @public
 */
export function keepPagerFocus(held: Element | null): boolean {
  if (!held?.matches(OFF)) return false;
  const { body } = held.ownerDocument;
  const active = focusedElement(held.ownerDocument);
  if (active && active !== held && active !== body) return false;
  let row = held.parentElement;
  let current: Element | null = null;
  for (let level = 0; row && !current && level < LEVELS; level++) {
    current = row.querySelector(CURRENT_PAGE);
    row = row.parentElement;
  }
  // Some kits mark a plain link inside the item that takes the focus.
  const target = current?.closest<HTMLElement>("button,[href],[tabindex]");
  target?.focus();
  return target != null && focusedElement(held.ownerDocument) === target;
}
