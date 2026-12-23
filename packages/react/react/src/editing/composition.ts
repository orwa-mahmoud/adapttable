/**
 * Keys that belong to an input method while it composes a word.
 *
 * Enter picks a candidate and Escape drops the composition: neither is meant
 * for the editor around it.
 */

/** Whether a key press belongs to a composition, from a React or a DOM event. */
function isComposingKey(event: object): boolean {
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
