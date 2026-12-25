/** The controls of a row that only a feature brings. */
import { drawSelectionCheckbox } from "../selection/selectionCheckboxSlot";
import type { UseDataTableShellResult } from "../useDataTableShell";
import type { TableChromeSlots } from "./tableChrome";

/**
 * The row controls a kit's features draw: the selection checkbox of
 * `selection()` and `bulkActions()`. A kit's table spreads them into its
 * controls.
 *
 * @param shell - The table's shell.
 * @returns The controls.
 *
 * @public
 */
export function featureRowControls<TRow>(
  shell: Pick<UseDataTableShellResult<TRow>, "rowFills" | "table">
): Pick<TableChromeSlots<TRow>, "SelectionCheckbox"> {
  return {
    SelectionCheckbox: (control) =>
      drawSelectionCheckbox(shell.rowFills.value, {
        ...control,
        mobile: shell.table.isMobile.value,
      }),
  };
}
