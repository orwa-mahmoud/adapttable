import { createKitContextMenu } from "@adapttable/vue/adapter";

import { bvnContextMenuSlots } from "./actions/bvnRemainingControls";

/** Right-click actions, drawn with this kit's menu. @public */
export const contextMenu =
  /* @__PURE__ */ createKitContextMenu(bvnContextMenuSlots);
export type { ContextMenuOptions } from "@adapttable/vue/features";
