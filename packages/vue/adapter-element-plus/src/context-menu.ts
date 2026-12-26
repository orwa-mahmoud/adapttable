import { createKitContextMenu } from "@adapttable/vue/adapter";

import { elementContextMenuSlots } from "./actions/elementRemainingControls";

/** Right-click actions, drawn with this kit's menu. @public */
export const contextMenu = /* @__PURE__ */ createKitContextMenu(
  elementContextMenuSlots
);
export type { ContextMenuOptions } from "@adapttable/vue/features";
