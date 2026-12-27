/**
 * The keyboard while rows change their order. Vue moves a row by taking its
 * element out and putting it back in, and the browser gives up the focus of
 * whatever is taken out: an open editor, a checkbox, a button.
 */
import { type ShallowRef, watch } from "vue";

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
 */
function holdThroughMove(held: HTMLElement, root: HTMLElement): () => void {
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
    const { activeElement, body } = held.ownerDocument;
    if (!held.isConnected || (activeElement && activeElement !== body)) return;
    held.focus({ preventScroll: true });
    if (
      selection &&
      (held instanceof HTMLInputElement || held instanceof HTMLTextAreaElement)
    )
      held.setSelectionRange(...selection);
  };
}

/**
 * Keep the focus on a control of a row as the row moves.
 *
 * @param rows - What the table draws; a new value is a new order.
 * @param root - The table's element.
 */
export function useKeptMovedFocus(
  rows: () => unknown,
  root: Readonly<ShallowRef<HTMLElement | null>>
): void {
  let release: (() => void) | undefined;
  const end = (): void => {
    release?.();
    release = undefined;
  };
  watch(rows, () => {
    end();
    const table = root.value;
    const held = table?.ownerDocument.activeElement;
    if (
      table &&
      held instanceof HTMLElement &&
      table.contains(held) &&
      held.closest("[data-row-id]")
    )
      release = holdThroughMove(held, table);
  });
  watch(rows, end, { flush: "post" });
}
