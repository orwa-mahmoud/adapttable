/**
 * What a column says when a key moves or resizes it.
 *
 * The grip and the resize handle keep the reader's focus, so nothing else
 * tells them what the key did. The binding hands over the words and its live
 * region; when to speak, and with which numbers, is decided with the key.
 */
import type { TableLabels } from "../types";

/**
 * How a column's key handler speaks.
 *
 * @public
 */
export interface ColumnKeyAnnouncer {
  /** The column's name, as its header shows it. */
  readonly column: string;
  /** Resolved labels. */
  readonly labels: Pick<TableLabels, "columnMoved" | "columnResized">;
  /** Put the sentence into the table's live region. */
  readonly say: (message: string) => void;
}
