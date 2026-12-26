import { createAdapterCollapsibleColumnGroupsFeature } from "@adapttable/vue/adapter";

import { vuesticColumnGroupToggle } from "./vuesticHierarchyControls";

export { columnGroups } from "@adapttable/vue/features";
/** Column groups that open and close, with the kit's toggle. @public */
export const collapsibleColumnGroups =
  /* @__PURE__ */ createAdapterCollapsibleColumnGroupsFeature(
    vuesticColumnGroupToggle
  );
