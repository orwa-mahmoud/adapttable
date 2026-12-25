import {
  loadingPlaceholders,
  type SkeletonLoadingProps,
  withProps,
} from "@adapttable/vue/adapter";
import { BCard, BPlaceholder } from "bootstrap-vue-next";
import { h, type VNodeChild } from "vue";

/** Real table/card placeholders; the parent supplies the one spoken status. */
export const BvnLoadingState = /* @__PURE__ */ withProps(
  function BvnLoadingState(props: SkeletonLoadingProps): VNodeChild {
    return loadingPlaceholders(props, {
      // The classes of the table that replaces it: its rows keep their lines and
      // padding.
      tableClass: "table align-middle mb-0",
      line: (attrs, width) =>
        h(BPlaceholder, { ...attrs, animation: "glow", width }),
      card: (attrs, lines) => h(BCard, attrs, { default: lines }),
    });
  },
  ["rows", "columns", "mobile", "underHeader", "classNames"]
);
