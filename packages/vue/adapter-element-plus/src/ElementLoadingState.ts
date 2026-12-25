import {
  loadingPlaceholders,
  type SkeletonLoadingProps,
  withProps,
} from "@adapttable/vue/adapter";
import { ElCard, ElSkeleton, ElSkeletonItem } from "element-plus";
import { h, type VNodeChild } from "vue";

/** Real table/card placeholders; the parent supplies the one spoken status. */
export const ElementLoadingState = /* @__PURE__ */ withProps(
  function ElementLoadingState(props: SkeletonLoadingProps): VNodeChild {
    // The bars take their color and shimmer from the skeleton around them.
    return h(
      ElSkeleton,
      { animated: true },
      {
        template: () =>
          loadingPlaceholders(props, {
            line: (attrs, width) =>
              h(ElSkeletonItem, {
                ...attrs,
                variant: "text",
                style: { width: `${width}%` },
              }),
            card: (attrs, lines) =>
              h(ElCard, { shadow: "never", ...attrs }, { default: lines }),
          }),
      }
    );
  },
  ["rows", "columns", "mobile", "underHeader", "classNames"]
);
