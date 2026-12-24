/** Say in development that nothing takes the edits a table's columns allow. */
import { devWarn } from "../utils/devWarn";

/**
 * Warn when a column is `editable` and no handler takes a new value. A paste or
 * a fill handler is one: such a table opens no editor and still writes.
 *
 * @param editable - Whether a column is marked `editable`.
 * @param host - The table's composed handlers that take a cell's new value.
 *
 * @public
 */
export function warnEditableWithoutWriter(
  editable: boolean,
  host: {
    readonly onCellEdit?: unknown;
    readonly onRowEdit?: unknown;
    readonly onBatchEdit?: unknown;
    readonly onCellPaste?: unknown;
    readonly onCellFill?: unknown;
  }
): void {
  devWarn(() =>
    !editable ||
    host.onCellEdit ||
    host.onRowEdit ||
    host.onBatchEdit ||
    host.onCellPaste ||
    host.onCellFill
      ? []
      : [
          "columns declare `editable` but no edit handler is composed, so cells cannot be edited. Add `editing(handler)` to the table's features.",
        ]
  );
}
