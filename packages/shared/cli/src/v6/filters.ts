/**
 * The Filters button is `filters()`. A React table whose columns declare a
 * filter drew the button with no feature behind it, so it composes one.
 */
import type { FeatureRule } from "../composeFeatures";

/** A column's own filter: `filter: …`, or the name alone. */
const COLUMN_FILTER = /[{,]\s*filter\s*[:,}]/;

export const FILTERS: FeatureRule = {
  feature: "filters",
  entry: "filters",
  alias: "tableFilters",
  argument: "[]",
  composedBy: [
    "filters",
    "headerFilters",
    "filteringFamily",
    "standardFeatures",
  ],
  frameworks: ["react"],
  read: (table) => ({
    add: !table.upgraded && COLUMN_FILTER.test(table.columns),
  }),
};
