/**
 * A passed column layout that a table without a layout feature does not apply.
 *
 * A table with no layout feature draws the declared columns and reads only
 * the display names of the layout it was given.
 */
import type { ColumnLayoutState } from "@adapttable/core";

/**
 * Whether a passed layout holds a choice only a layout feature applies: a
 * hidden column, an order, a pin or a width. Display names apply on every
 * table, and collapsed groups belong to `collapsibleColumnGroups()`.
 *
 * @param layout - The `columnLayout` or `defaultColumnLayout` a table was given.
 * @returns True when a table without a layout feature would drop part of it.
 */
/* @__NO_SIDE_EFFECTS__ */
export function layoutNeedsFeature(
  layout: Partial<ColumnLayoutState> | undefined
): boolean {
  if (layout === undefined) return false;
  const { hidden = [], order = [], pinned = {}, widths = {} } = layout;
  return (
    hidden.length > 0 ||
    order.length > 0 ||
    Object.keys(pinned).length > 0 ||
    Object.keys(widths).length > 0
  );
}
