/**
 * The search field — `@adapttable/vue-unstyled/search`.
 *
 * `search()` draws the kit's field in the toolbar. Without it the table draws
 * no search field; its source can still be searched.
 */
import { createAdapterSearchFeature } from "@adapttable/vue/adapter";
import { h } from "vue";

const liveStyle = {
  position: "absolute",
  width: "1px",
  height: "1px",
  padding: 0,
  margin: "-1px",
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
  border: 0,
} as const;

/** Draw the search field in the toolbar. @public */
export const search = /* @__PURE__ */ createAdapterSearchFeature(
  ({ attrs, label, classNames }) =>
    h(
      "label",
      {
        "data-adapttable-part": "search-field",
        class: classNames.searchWrapper,
        style: {
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          minInlineSize: 0,
        },
      },
      [
        h("span", { style: liveStyle }, label),
        h(
          "svg",
          {
            "data-adapttable-part": "search-icon",
            class: classNames.searchIcon,
            viewBox: "0 0 24 24",
            width: "16",
            height: "16",
            "aria-hidden": "true",
            focusable: "false",
            style: { flexShrink: 0 },
            fill: "none",
            stroke: "currentColor",
          },
          [
            h("circle", { cx: "10", cy: "10", r: "6" }),
            h("path", { d: "m15 15 5 5" }),
          ]
        ),
        h("input", attrs),
      ]
    )
);
