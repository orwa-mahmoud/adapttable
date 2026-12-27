/** A Vue table draws row actions from the kit's feature, never from its props. */
import type { FeatureRule } from "../composeFeatures";

const ROW_ACTION_PROPS = [
  "rowActions",
  "onAddRow",
  "onDuplicateRow",
  "onDeleteRow",
  "confirmDeleteRow",
];

export const VUE_ROW_ACTIONS: FeatureRule = {
  feature: "rowActions",
  entry: "row-actions",
  alias: "tableRowActions",
  composedBy: ["rowActions"],
  frameworks: ["vue"],
  read: (table) => {
    const name = ROW_ACTION_PROPS.find((each) => table.prop(each));
    if (name === undefined) return {};
    return {
      ask: `a table draws no row buttons for its ${name} prop, which is an option of rowActions()`,
      drop: [table.prop(name)],
    };
  },
};
