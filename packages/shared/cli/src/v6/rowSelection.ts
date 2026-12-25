/**
 * React's column checkboxes and selection figures come without a column of row
 * checkboxes, which is `selection()`.
 */
import type { FeatureRule } from "../composeFeatures";

export const ROW_SELECTION: FeatureRule = {
  feature: "selection",
  entry: "selection",
  alias: "rowSelection",
  composedBy: ["selection", "bulkActions"],
  frameworks: ["react"],
  read: (table) => ({
    add:
      !table.upgraded &&
      table.composes("columnSelectionCheckbox", "selectionStats"),
  }),
};
