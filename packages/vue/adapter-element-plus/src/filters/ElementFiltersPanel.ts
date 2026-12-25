import { createKitFiltersPanel, funnelGlyph } from "@adapttable/vue/adapter";
import { ElIcon, ElTag } from "element-plus";
import { h } from "vue";

import { elementButton } from "../controls/button";
import { ElementFilterSurface } from "./ElementFilterSurface";
import { ElementFilterTree } from "./ElementFilterTree";

export const ElementFiltersPanel = /* @__PURE__ */ createKitFiltersPanel(
  "ElementFiltersPanel",
  {
    button: elementButton,
    icon: (attrs) =>
      h(ElIcon, attrs, {
        default: () => funnelGlyph({ focusable: "false" }, {}),
      }),
    // A span beside the icon takes Element Plus's own spacing.
    caption: (label) => h("span", label),
    count: (attrs, count) =>
      h(ElTag, { ...attrs, size: "small", round: true }, { default: count }),
    Tree: ElementFilterTree,
    Surface: ElementFilterSurface,
  }
);
