/**
 * Open or close a native modal dialog to match the table's state.
 *
 * @param dialog - The dialog element.
 * @param open - Whether it should show.
 * @returns Whether this call opened it.
 *
 * @public
 */
export function syncNativeDialog(
  dialog: HTMLDialogElement,
  open: boolean
): boolean {
  if (open === dialog.open) return false;
  if (open) {
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.open = true;
    return true;
  }
  if (typeof dialog.close === "function") dialog.close();
  else dialog.open = false;
  return false;
}
