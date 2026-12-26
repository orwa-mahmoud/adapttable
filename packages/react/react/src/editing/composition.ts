/**
 * Keys that belong to an input method while it composes a word.
 *
 * Enter picks a candidate and Escape drops the composition: neither is meant
 * for the editor around it.
 */

import { isComposingKey } from "@adapttable/core/binding";

export { isComposingKey };

/**
 * An editor's key handler that leaves a composition's keys to the input
 * method.
 */
export function outsideComposition<TEvent extends object>(
  onKeyDown: (event: TEvent) => void
): (event: TEvent) => void {
  return (event) => {
    if (!isComposingKey(event)) onKeyDown(event);
  };
}

/**
 * The keys of a one-line text field: Enter commits it and Escape abandons it,
 * unless an input method is composing a word.
 *
 * @param onCommit - Called on Enter.
 * @param onCancel - Called on Escape.
 * @returns The field's key handler.
 *
 * @public
 */
export function commitOrCancelKeys(
  onCommit: () => void,
  onCancel: () => void
): (event: { readonly key: string }) => void {
  return outsideComposition((event) => {
    if (event.key === "Enter") onCommit();
    if (event.key === "Escape") onCancel();
  });
}
