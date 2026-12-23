import { createAdapterTreeFeature } from "@adapttable/react/adapter";

import { TreeCell, TreeToggle } from "./components/kitControls";

/**
 * Render rows as an expandable tree, with native controls chevron.
 *
 * @public
 */
export const tree = /* @__PURE__ */ createAdapterTreeFeature({
  TreeCell,
  TreeToggle,
});
