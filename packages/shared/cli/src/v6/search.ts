/** The search field is `search()`. */
import type { FeatureRule } from "../composeFeatures";
import { isOff } from "./flags";

export const SEARCH: FeatureRule = {
  feature: "search",
  entry: "search",
  alias: "searchField",
  composedBy: ["search", "standardFeatures"],
  always: true,
  read: (table) => ({
    add: !table.upgraded && !isOff(table.prop("searchable")),
  }),
};
