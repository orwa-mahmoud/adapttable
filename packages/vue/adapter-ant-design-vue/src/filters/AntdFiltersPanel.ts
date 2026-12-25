import { createKitFiltersPanel, funnelGlyph } from "@adapttable/vue/adapter";
import { Tag } from "ant-design-vue";
import { h } from "vue";

import { antdButton } from "../controls/button";
import { antdIcon } from "../controls/icon";
import { AntdFilterSurface } from "./AntdFilterSurface";
import { AntdFilterTree } from "./AntdFilterTree";

export const AntdFiltersPanel = /* @__PURE__ */ createKitFiltersPanel(
  "AntdFiltersPanel",
  {
    button: antdButton,
    icon: (attrs) =>
      antdIcon(
        attrs,
        funnelGlyph({ width: "1em", height: "1em", focusable: "false" }, {})
      ),
    count: (attrs, count) => h(Tag, attrs, { default: count }),
    Tree: AntdFilterTree,
    Surface: AntdFilterSurface,
  }
);
