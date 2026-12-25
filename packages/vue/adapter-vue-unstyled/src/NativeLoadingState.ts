import {
  loadingPlaceholders,
  type SkeletonLoadingProps,
  withProps,
} from "@adapttable/vue/adapter";
import { h, type VNodeChild } from "vue";

/** Real table/card placeholders; the parent supplies the one spoken status. */
export const NativeLoadingState = /* @__PURE__ */ withProps(
  function NativeLoadingState(props: SkeletonLoadingProps): VNodeChild {
    return loadingPlaceholders(props, {
      cardsStyle: { display: "grid", gap: "0.75rem" },
      line: (attrs, width) =>
        h("span", {
          ...attrs,
          style: {
            display: "block",
            height: "0.75em",
            borderRadius: "0.25em",
            background: "currentColor",
            opacity: 0.12,
            width: `${width}%`,
          },
        }),
      card: (attrs, lines) =>
        h(
          "div",
          {
            ...attrs,
            style: {
              display: "grid",
              gap: "0.5rem",
              padding: "1rem",
              border:
                "1px solid color-mix(in srgb, currentColor 12%, transparent)",
              borderRadius: "0.5rem",
            },
          },
          lines()
        ),
    });
  },
  ["rows", "columns", "mobile", "underHeader", "classNames"]
);
