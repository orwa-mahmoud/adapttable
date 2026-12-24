/**
 * A passed column layout that a table without a layout feature does not apply.
 *
 * A table with no layout feature draws the declared columns and reads only the
 * display names of the layout it was given.
 */
import { devWarn } from "../utils/devWarn";
import type { ColumnLayoutState } from "./columnLayoutModel";

/**
 * Whether a passed layout holds a choice only a layout feature applies: a
 * hidden column, an order, a pin or a width. Display names apply on every
 * table, and collapsed groups belong to `collapsibleColumnGroups()`.
 */
function layoutNeedsFeature({
  hidden = [],
  order = [],
  pinned = {},
  widths = {},
}: Partial<ColumnLayoutState>): boolean {
  return (
    hidden.length > 0 ||
    order.length > 0 ||
    Object.keys(pinned).length > 0 ||
    Object.keys(widths).length > 0
  );
}

/**
 * Say in development that a table drops part of the layout it was given,
 * and name the feature that applies it. A binding calls this for a table with
 * no layout feature, once its features have mounted.
 *
 * @param layout - The `columnLayout` or `defaultColumnLayout` a table was given.
 */
export function warnUnappliedColumnLayout(
  layout: Partial<ColumnLayoutState> | undefined
): void {
  devWarn(() =>
    layout && layoutNeedsFeature(layout)
      ? [
          "a column layout is passed but no layout feature is composed — its hidden columns, order, pins and widths are not applied. Add `columnLayout()` from the kit's `/column-layout` entry to the table's features.",
        ]
      : []
  );
}
