/** What the placeholders of a first load share between the kits. */
import type { ReactElement } from "react";

import { VISUALLY_HIDDEN } from "../a11y/visuallyHidden";

/**
 * The width of a placeholder line. The first column holds the row's title, so
 * its line is the longest.
 *
 * @param column - The column's place among the data columns.
 * @returns A CSS width.
 *
 * @public
 */
export const loadingLineWidth = (column: number): string =>
  column === 0 ? "70%" : "55%";

/**
 * Says that rows are loading, to a screen reader alone: for placeholder rows
 * drawn inside a table that has rows and a header of its own.
 *
 * @public
 */
export function LoadingStatus({
  label,
}: Readonly<{ label: string }>): ReactElement {
  return (
    <span
      role="status"
      aria-busy="true"
      aria-live="polite"
      data-adapttable-part="loading"
      style={VISUALLY_HIDDEN}
    >
      {label}
    </span>
  );
}
