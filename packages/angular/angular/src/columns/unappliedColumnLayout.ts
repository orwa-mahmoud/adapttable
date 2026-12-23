/**
 * A passed column layout that a table without a layout feature does not apply.
 *
 * A kit table with no layout feature draws the declared columns and reads only
 * the display names of the layout it was given.
 */
import type { ColumnLayoutState } from "@adapttable/core";

/**
 * The features that apply a table's column layout: each one reads or changes
 * the hidden columns, order, pins and widths.
 */
export const COLUMN_LAYOUT_FEATURE_IDS: ReadonlySet<string> = new Set([
  "column-layout",
  "column-menu",
  "resizable-columns",
  "collapsible-column-groups",
  "context-menu",
  "saved-views",
  "fit-columns",
]);

/**
 * Whether a composition holds a feature that applies the column layout.
 *
 * @param features - The table's composed features.
 * @returns True when one of {@link COLUMN_LAYOUT_FEATURE_IDS} is composed.
 */
export function appliesColumnLayout(
  features: readonly { readonly id?: string }[]
): boolean {
  return features.some((feature) =>
    COLUMN_LAYOUT_FEATURE_IDS.has(feature.id ?? "")
  );
}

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
