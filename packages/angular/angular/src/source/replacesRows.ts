/** Whether a failed load takes the place of the rows. */
import type { TableErrorState } from "@adapttable/core/binding";

/**
 * A failure stands in place of the rows, or under them: an infinite list whose
 * next page failed keeps the rows it has loaded.
 *
 * @param failure - The table's failure, if any.
 * @returns Whether no rows are drawn.
 */
export function replacesRows(failure: TableErrorState | undefined): boolean {
  return failure !== undefined && failure.keepsRows !== true;
}
