/**
 * Keys that belong to an input method while it composes a word.
 *
 * Enter picks a candidate and Escape drops the composition: neither is meant
 * for the editor around it.
 */

/** Whether a key press belongs to a composition, from a React or a DOM event. */
export function isComposingKey(event: object): boolean {
  const { nativeEvent, isComposing } = event as {
    readonly nativeEvent?: { readonly isComposing?: boolean };
    readonly isComposing?: boolean;
  };
  return (nativeEvent?.isComposing ?? isComposing) === true;
}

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
