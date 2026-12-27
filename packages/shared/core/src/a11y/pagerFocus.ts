/**
 * Where focus goes when a page button turns itself off.
 *
 * "Next" is disabled on the last page and "Previous" on the first, so the
 * press that gets there disables the button that holds focus. A disabled
 * control gives focus up to the document, and the next Tab starts from the
 * top of the page.
 */
import { focusFirst } from "./focusAfterRemoval";

const OFF = ':disabled,[aria-disabled="true"]';
const CURRENT_PAGE = '[aria-current="page"],[aria-current="true"]';

/** How far above a page button the row that holds every page button may be. */
const LEVELS = 5;

/** Focus the list item around a page's mark, in a kit whose items take focus. */
function focusItem(current: Element): boolean {
  const item = current.closest<HTMLElement>("li[tabindex]");
  item?.focus();
  return item !== null;
}

/** Whether focus is on `held` still, or on nothing at all. */
function isFree(held: Element): boolean {
  const { activeElement, body } = held.ownerDocument;
  return (
    activeElement === null || activeElement === held || activeElement === body
  );
}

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
  if (!held?.matches(OFF) || !isFree(held)) return false;
  let row = held.parentElement;
  for (let level = 0; row && level < LEVELS; level++) {
    const current = row.querySelector(CURRENT_PAGE);
    if (current) return focusFirst(row, [CURRENT_PAGE]) || focusItem(current);
    row = row.parentElement;
  }
  return false;
}
