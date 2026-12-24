/**
 * Whether a key press belongs to an input method that is composing a word.
 *
 * Enter picks a candidate and Escape drops the composition: neither is meant
 * for the editor or the overlay around the field. Reads a DOM event, or one
 * that wraps it as `nativeEvent`.
 *
 * @param event - The key event.
 * @returns Whether to leave the key to the input method.
 */
export function isComposingKey(event: object): boolean {
  const { nativeEvent, isComposing } = event as {
    readonly nativeEvent?: { readonly isComposing?: boolean };
    readonly isComposing?: boolean;
  };
  return (nativeEvent?.isComposing ?? isComposing) === true;
}
