/** A passed column layout is applied by a layout feature. */
import type { FeatureRule } from "../composeFeatures";

export const COLUMN_LAYOUT: FeatureRule = {
  feature: "columnLayout",
  entry: "column-layout",
  alias: "applyColumnLayout",
  composedBy: [
    "columnLayout",
    "columnMenu",
    "resizableColumns",
    "fitColumns",
    "collapsibleColumnGroups",
    "contextMenu",
    "savedViews",
    "columnLayoutFamily",
    "standardFeatures",
  ],
  read: (table) => ({
    add: Boolean(
      table.prop("columnLayout") ?? table.prop("defaultColumnLayout")
    ),
  }),
};
