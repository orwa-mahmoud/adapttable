/** The controls of a row that only a feature brings. */
import {
  drawRowActions,
  type RowActionsControlProps,
} from "../rows/rowActionsControl";
import { drawSelectionCheckbox } from "../selection/selectionCheckboxSlot";
import type { UseDataTableShellResult } from "../useDataTableShell";
import type { TableChromeSlots } from "./tableChrome";

/**
 * The row controls a kit's features draw: the selection checkbox of
 * `selection()` and `bulkActions()`, and the actions of `rowActions()` and
 * `rowPinning()`. A kit's table spreads them into its controls.
 *
 * @param shell - The table's shell.
 * @param look - How the table draws its row actions, read as they are drawn.
 * @returns The controls.
 *
 * @public
 */
export function featureRowControls<TRow>(
  shell: Pick<UseDataTableShellResult<TRow>, "rowFills" | "table">,
  look: () => Omit<RowActionsControlProps<TRow>, "controls" | "label">
): Pick<TableChromeSlots<TRow>, "SelectionCheckbox" | "RowActions"> {
  return {
    SelectionCheckbox: (control) =>
      drawSelectionCheckbox(shell.rowFills.value, {
        ...control,
        mobile: shell.table.isMobile.value,
      }),
    RowActions: ({ controls }) =>
      drawRowActions(shell.rowFills.value, {
        controls,
        label: shell.table.labels.value.rowActionsMenu,
        ...look(),
      }),
  };
}
