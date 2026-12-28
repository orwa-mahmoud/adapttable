import { eventOrigin } from "../actions/tableClaims";

/** How often two sides may pull at the focus before the other one keeps it. */
const MOST_RETURNS = 3;

/** What a reader can move to in the dialog, by a screen reader too. */
const CONTROLS = "a[href],button,input,select,textarea";

/**
 * Keep the focus in a dialog's field while the dialog opens. As it does, a
 * library focuses the dialog itself, a hidden stop at its edge, or the button of
 * a panel that closes under it; what is typed next is meant for the field.
 *
 * It ends with the reader's first key or press, or with the focus on another
 * control of the dialog, where a screen reader moves it without either.
 *
 * Call it before focusing the field: a panel can answer that focus by closing,
 * and give its button the focus in the same moment.
 *
 * @param field - The field the dialog opens on.
 * @returns Stops holding the focus.
 *
 * @internal
 */
export function holdOpeningFocus(field: HTMLElement): () => void {
  const page = field.ownerDocument;
  let returns = 0;
  const stop = (): void => {
    page.removeEventListener("focusin", moved);
    page.removeEventListener("keydown", stop, true);
    page.removeEventListener("pointerdown", stop, true);
  };
  const moved = (event: Event): void => {
    const target = eventOrigin(event);
    if (target === field) return;
    const dialog = field.closest("[role='dialog'],dialog");
    const chosen =
      target instanceof Element &&
      target.matches(CONTROLS) &&
      dialog?.contains(target) === true;
    returns += 1;
    if (chosen || !field.isConnected || returns > MOST_RETURNS) stop();
    else field.focus();
  };
  page.addEventListener("focusin", moved);
  page.addEventListener("keydown", stop, true);
  page.addEventListener("pointerdown", stop, true);
  return stop;
}
