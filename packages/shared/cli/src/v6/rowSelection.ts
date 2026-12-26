/**
 * Column checkboxes and selection figures read the selected cells. The column of
 * row checkboxes is `selection()`, so a table that shows one composes it.
 */
import type { FeatureRule } from "../composeFeatures";

export const ROW_SELECTION: FeatureRule = {
  feature: "selection",
  entry: "selection",
  alias: "rowSelection",
  composedBy: ["selection", "bulkActions"],
  read: (table) => ({
    add:
      !table.upgraded &&
      table.composes("columnSelectionCheckbox", "selectionStats"),
  }),
};
