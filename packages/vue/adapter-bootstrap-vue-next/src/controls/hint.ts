import { hintsOnDemand } from "@adapttable/vue/adapter";

/**
 * A control with its hint in BootstrapVue Next's own tooltip, loaded with the
 * first pointer or focus on a hinted control. The control keeps its name; a
 * hint that says more than the name is its description.
 */
export const withBvnHint = /* @__PURE__ */ hintsOnDemand(() =>
  import("./BvnTip").then((part) => part.BvnTip)
);
