import { createAdapterCollapsibleColumnGroupsFeature } from "@adapttable/vue/adapter";

import { elementColumnGroupToggle } from "./elementHierarchyControls";

export { columnGroups } from "@adapttable/vue/features";
/** Column groups that open and close, with the kit's toggle. @public */
export const collapsibleColumnGroups =
  /* @__PURE__ */ createAdapterCollapsibleColumnGroupsFeature(
    elementColumnGroupToggle
  );
