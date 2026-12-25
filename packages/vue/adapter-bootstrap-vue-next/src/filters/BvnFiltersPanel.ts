import { createKitFiltersPanel, funnelGlyph } from "@adapttable/vue/adapter";
import { BBadge } from "bootstrap-vue-next";
import { h } from "vue";

import { bvnButton } from "../controls/button";
import { bvnIcon } from "../controls/icon";
import { BvnFilterSurface } from "./BvnFilterSurface";
import { BvnFilterTree } from "./BvnFilterTree";

export const BvnFiltersPanel = /* @__PURE__ */ createKitFiltersPanel(
  "BvnFiltersPanel",
  {
    button: bvnButton,
    icon: (attrs) =>
      bvnIcon(
        attrs,
        funnelGlyph({ width: "1em", height: "1em", focusable: "false" }, {})
      ),
    count: (attrs, count) =>
      h(
        BBadge,
        { ...attrs, variant: "primary", pill: true },
        { default: count }
      ),
    Tree: BvnFilterTree,
    Surface: BvnFilterSurface,
  }
);
