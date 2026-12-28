/**
 * The focus of a control whose row a framework moves. The row's element is taken
 * out and put back in, and the browser gives up the focus of whatever is taken
 * out: an open editor, a checkbox, a button.
 */
import { focusedElement } from "../utils/focusedElement";

/** The part of a text field that is selected; other controls have none. */
function selectionOf(held: HTMLElement): readonly [number, number] | undefined {
  if (!(
    held instanceof HTMLInputElement || held instanceof HTMLTextAreaElement
  ))
    return undefined;
  const { selectionStart, selectionEnd } = held;
  return selectionStart === null || selectionEnd === null
    ? undefined
    : [selectionStart, selectionEnd];
}

/**
 * Hold the focus of a control in a row until the change is drawn.
 *
 * @param held - The control that has the focus.
 * @param root - The table's element.
 * @returns Puts the focus back, when the move took it from the control.
 *
 * @internal
 */
export function holdFocusThroughMove(
  held: HTMLElement,
  root: HTMLElement
): () => void {
  const selection = selectionOf(held);
  // Some browsers report the move as the reader leaving, which saves an edit.
  const leaving = (event: Event): void => {
    if (event.target === held) event.stopImmediatePropagation();
  };
  root.addEventListener("blur", leaving, true);
  root.addEventListener("focusout", leaving, true);
  return () => {
    root.removeEventListener("blur", leaving, true);
    root.removeEventListener("focusout", leaving, true);
    const { body } = held.ownerDocument;
    const activeElement = focusedElement(held.ownerDocument);
    if (!held.isConnected || (activeElement && activeElement !== body)) return;
    held.focus({ preventScroll: true });
    if (
      selection &&
      (held instanceof HTMLInputElement || held instanceof HTMLTextAreaElement)
    )
      held.setSelectionRange(...selection);
  };
}
