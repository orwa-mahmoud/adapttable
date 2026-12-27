/** Three props of a Vue table are the features of the same names. */
import type { FeatureRule } from "../composeFeatures";
import { isOff, isOn } from "./flags";

/** A prop that turned a feature on. */
function replaced(
  feature: string,
  entry: string,
  alias: string,
  ...families: readonly string[]
): FeatureRule {
  return {
    feature,
    entry,
    alias,
    composedBy: [feature, "standardFeatures", ...families],
    frameworks: ["vue"],
    read: (table) => {
      const prop = table.prop(feature);
      if (!prop) return {};
      if (isOn(prop)) return { add: true, drop: [prop] };
      if (isOff(prop)) return { drop: [prop] };
      return {
        ask: `its ${feature} is decided while the table runs, so its features have to hold ${feature}() only while that is true`,
        drop: [prop],
      };
    },
  };
}

export const VUE_TABLE_PROPS: readonly FeatureRule[] = [
  replaced("multiSort", "multi-sort", "sortByColumns"),
  replaced(
    "fitColumns",
    "fit-columns",
    "fitTableColumns",
    "columnLayoutFamily"
  ),
  {
    ...replaced("collapsibleColumnGroups", "column-groups", "foldColumnGroups"),
    // The preset draws no group headings.
    composedBy: ["collapsibleColumnGroups"],
  },
];
