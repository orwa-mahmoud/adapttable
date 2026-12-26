import { createAdapterCollapsibleColumnGroupsFeature } from "@adapttable/vue/adapter";

import { rekaColumnGroupToggle } from "./tableControls";

export { columnGroups } from "@adapttable/vue/features";
/** Column groups that open and close, with the kit's toggle. @public */
export const collapsibleColumnGroups =
  /* @__PURE__ */ createAdapterCollapsibleColumnGroupsFeature(
    rekaColumnGroupToggle
  );
