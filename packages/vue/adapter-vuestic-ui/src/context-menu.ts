import { createKitContextMenu } from "@adapttable/vue/adapter";

import { vuesticContextMenuSlots } from "./actions/vuesticRemainingControls";

/** Right-click actions, drawn with this kit's menu. @public */
export const contextMenu = /* @__PURE__ */ createKitContextMenu(
  vuesticContextMenuSlots
);
export type { ContextMenuOptions } from "@adapttable/vue/features";
