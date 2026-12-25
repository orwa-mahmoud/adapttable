import { createKitFiltersPanel, funnelGlyph } from "@adapttable/vue/adapter";
import { h } from "vue";
import { VaChip } from "vuestic-ui";

import { vuesticButton } from "../controls/button";
import { vuesticIcon } from "../controls/icon";
import { VuesticFilterSurface } from "./VuesticFilterSurface";
import { VuesticFilterTree } from "./VuesticFilterTree";

export const VuesticFiltersPanel = /* @__PURE__ */ createKitFiltersPanel(
  "VuesticFiltersPanel",
  {
    button: vuesticButton,
    icon: (attrs) =>
      vuesticIcon(
        { ...attrs, style: { marginInlineEnd: "0.375rem" } },
        funnelGlyph({ width: "1em", height: "1em", focusable: "false" }, {})
      ),
    count: (attrs, count) =>
      h(VaChip, { ...attrs, size: "small" }, { default: count }),
    Tree: VuesticFilterTree,
    Surface: VuesticFilterSurface,
  }
);
