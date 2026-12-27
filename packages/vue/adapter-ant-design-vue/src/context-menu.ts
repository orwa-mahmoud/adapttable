import { createKitContextMenu } from "@adapttable/vue/adapter";

import { antdContextMenuSlots } from "./actions/antdRemainingControls";

/** Right-click actions, drawn with this kit's menu. @public */
export const contextMenu =
  /* @__PURE__ */ createKitContextMenu(antdContextMenuSlots);
export type { ContextMenuOptions } from "@adapttable/vue/features";
