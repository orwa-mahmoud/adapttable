import { createAdapterTreeFeature } from "@adapttable/react/adapter";

import { TreeCell, TreeToggle } from "./components/kitControls";

/**
 * Render rows as an expandable tree, with Ant Design's own chevron.
 *
 * @public
 */
export const tree = /* @__PURE__ */ createAdapterTreeFeature({
  TreeCell,
  TreeToggle,
});
