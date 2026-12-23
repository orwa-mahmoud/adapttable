/**
 * What a control is called when the same one stands beside many things.
 *
 * "Edit cell" on every field of a row form, or "Delete view" on every view,
 * tells a reader who hears one control at a time nothing about which. The
 * name is the action, then what it acts on, as the column menu writes it.
 */
import { declaredColumnName } from "../columns/columnNames";
import type { ColumnMetadata } from "../contracts/columns";
import { BASE_LABELS } from "../labelGroups/baseLabels";
import type { TableLabels } from "../types";

/**
 * A control's accessible name: its action, and the thing it acts on.
 *
 * @param action - The localized action, such as `labels.deleteView`.
 * @param name - The thing's own name; without one the action stands alone.
 * @returns `"Delete view: Overdue"`.
 *
 * @public
 */
export function controlName(action: string, name: string | undefined): string {
  const thing = name?.trim();
  return thing ? `${action}: ${thing}` : action;
}

/**
 * The accessible name of one field of a row form.
 *
 * @param column - The field's column.
 * @param labels - The table's labels.
 * @returns `"Edit cell: Price"`.
 *
 * @public
 */
export function editFieldName<TRow>(
  column: ColumnMetadata<TRow>,
  labels: Pick<TableLabels, "editCell">
): string {
  return controlName(
    labels.editCell ?? BASE_LABELS.editCell,
    declaredColumnName(column)
  );
}
