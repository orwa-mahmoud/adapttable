import {
  loadingPlaceholders,
  type SkeletonLoadingProps,
  withProps,
} from "@adapttable/vue/adapter";
import { Card, Skeleton } from "ant-design-vue";
import { h, type VNodeChild } from "vue";

/** Real table/card placeholders; the parent supplies the one spoken status. */
export const AntdLoadingState = /* @__PURE__ */ withProps(
  function AntdLoadingState(props: SkeletonLoadingProps): VNodeChild {
    return loadingPlaceholders(props, {
      line: (attrs, width) =>
        h(Skeleton, {
          ...attrs,
          active: true,
          title: { width: `${width}%` },
          paragraph: false,
        }),
      card: (attrs, lines) => h(Card, attrs, { default: lines }),
    });
  },
  ["rows", "columns", "mobile", "underHeader", "classNames"]
);
