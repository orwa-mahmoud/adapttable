import { hintsOnDemand } from "@adapttable/vue/adapter";

/**
 * A control with its hint in shadcn-vue's tooltip, loaded with the first
 * pointer or focus on a hinted control. The control keeps its own name; a hint
 * that says more than the name is its description.
 */
export const withShadcnHint = /* @__PURE__ */ hintsOnDemand(() =>
  import("./ShadcnTip").then((part) => part.ShadcnTip)
);
