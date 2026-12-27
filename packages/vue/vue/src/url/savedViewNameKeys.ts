import { isComposingKey } from "@adapttable/core/binding";

/**
 * The keys of a saved view's name field: Enter keeps the name, Escape leaves
 * it as it was. A key that belongs to an input method does neither.
 *
 * @param control - What the binding gives the kit's name field.
 * @returns The field's `keydown` listener.
 *
 * @public
 */
export function savedViewNameKeys(control: {
  readonly onCommit: () => void;
  readonly onCancel: () => void;
}): (event: KeyboardEvent) => void {
  return (event) => {
    const escape = event.key === "Escape";
    // What stands around the field closes on the Escape after this one.
    if (escape) event.stopPropagation();
    if (isComposingKey(event) || (!escape && event.key !== "Enter")) return;
    event.preventDefault();
    if (escape) control.onCancel();
    else control.onCommit();
  };
}
