/** The key code of a press an input method has already taken. */
const TAKEN_BY_INPUT_METHOD = 229;

/** What a key event says about a composition. */
interface ComposingEvent {
  readonly isComposing?: boolean;
  readonly keyCode?: number;
}

/**
 * Whether a key press belongs to an input method that is composing a word.
 *
 * Enter picks a candidate and Escape drops the composition: neither is meant
 * for the editor or the overlay around the field. Reads a DOM event, or one
 * that wraps it as `nativeEvent`. Safari ends the composition before it reports
 * the key that ended it, so there only the key code tells.
 *
 * @param event - The key event.
 * @returns Whether to leave the key to the input method.
 */
export function isComposingKey(event: object): boolean {
  const { nativeEvent } = event as { readonly nativeEvent?: ComposingEvent };
  const { isComposing, keyCode }: ComposingEvent = nativeEvent ?? event;
  return isComposing === true || keyCode === TAKEN_BY_INPUT_METHOD;
}
