import { hintsOnDemand } from "@adapttable/vue/adapter";

/** How long the pointer rests before a hint opens, as in Naive UI. */
const DELAY_MS = 100;

/**
 * A control with its hint in Naive UI's tooltip, loaded with the first pointer
 * or focus on a hinted control. The control keeps its own name; a hint that
 * says more than the name is its description.
 */
export const withNaiveHint = /* @__PURE__ */ hintsOnDemand(
  () => import("./NaiveTip").then((part) => part.NaiveTip),
  DELAY_MS
);
