import {
  loadingPlaceholders,
  type SkeletonLoadingProps,
  withProps,
} from "@adapttable/vue/adapter";
import { h, type VNodeChild } from "vue";
import { VaCard, VaCardContent, VaSkeleton } from "vuestic-ui";

/** Real table/card placeholders; the parent supplies the one spoken status. */
export const VuesticLoadingState = /* @__PURE__ */ withProps(
  function VuesticLoadingState(props: SkeletonLoadingProps): VNodeChild {
    return loadingPlaceholders(props, {
      line: (attrs, width) =>
        h(VaSkeleton, {
          ...attrs,
          variant: "text",
          width: `${width}%`,
          // Placeholders show as soon as they mount, and stay decorative: the
          // table's own announcer speaks the loading state once.
          delay: 0,
          role: null,
          "aria-live": null,
          "aria-label": null,
          "aria-atomic": null,
        }),
      card: (attrs, lines) =>
        h(VaCard, attrs, {
          default: () => h(VaCardContent, null, { default: lines }),
        }),
    });
  },
  ["rows", "columns", "mobile", "underHeader", "classNames"]
);
