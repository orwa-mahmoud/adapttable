/**
 * The address bar is `urlState()`: a table keeps its view in the address when
 * it composes the feature, whose options take the place of three props.
 */
import type { FeatureRule, Need, TableView } from "../composeFeatures";
import { isOff, isOn } from "./flags";

/** The features that keep state in the table's own address. */
const ADDRESS_FEATURES = [
  "densityChooser",
  "findInTable",
  "rowPinning",
  "savedViews",
  "views",
  "standardFeatures",
];

/** Angular's column layout and group toggles are in the address too. */
const ANGULAR_ADDRESS_FEATURES = [
  "collapsibleColumnGroups",
  "columnLayout",
  "columnMenu",
  "fitColumns",
  "resizableColumns",
];

/** Whether a table of a source, whose hook has its own address, needs one. */
function keepsAnAddress(table: TableView): boolean {
  return (
    table.composes(...ADDRESS_FEATURES) ||
    (table.framework === "angular" &&
      table.composes(...ANGULAR_ADDRESS_FEATURES))
  );
}

function read(table: TableView): Need {
  const key = table.prop("urlKey");
  const adapter = table.prop("urlAdapter");
  const sync = table.prop("urlSync");
  const drop = [key, adapter, sync];
  if (isOff(sync)) return { off: true, drop };
  if (sync && !isOn(sync)) {
    return {
      ask: "its urlSync is decided while the table runs, so its features have to hold urlState() only while that is true",
      drop: [sync],
    };
  }
  if (!key && !adapter) {
    if (table.upgraded) return { drop };
    if (table.prop("source") && !keepsAnAddress(table)) return { drop };
  }
  return { add: true, options: { key, adapter }, drop };
}

export const URL_STATE: FeatureRule = {
  feature: "urlState",
  entry: "url-state",
  alias: "tableUrlState",
  composedBy: ["urlState", "standardFeatures"],
  always: true,
  read,
};
