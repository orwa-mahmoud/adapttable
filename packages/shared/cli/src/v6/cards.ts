/** The phone cards, and the sort select, are `cards()`. */
import type { FeatureRule, TableView } from "../composeFeatures";
import { isOff } from "./flags";

/** Whether the table draws something of the feature on any screen. */
function drawsCards(table: TableView): boolean {
  if (table.prop("sortByOptions") || table.composes("views")) return true;
  const neverNarrow = table.prop("mobileBreakpoint")?.value.trim() === "0";
  return !isOff(table.prop("forceMobile")) && !neverNarrow;
}

export const CARDS: FeatureRule = {
  feature: "cards",
  entry: "cards",
  alias: "phoneCards",
  composedBy: ["cards", "standardFeatures"],
  always: true,
  read: (table) => ({ add: !table.upgraded && drawsCards(table) }),
};
