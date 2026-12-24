import { createKitContextMenu } from "@adapttable/vue/adapter";

import { nativeContextMenuSlots } from "./actions/nativeControls";

/** Right-click actions, drawn with this kit's menu. @public */
export const contextMenu = /* @__PURE__ */ createKitContextMenu((names) => ({
  Surface: (control) => nativeContextMenuSlots(names()).Surface(control),
  Item: (control) => nativeContextMenuSlots(names()).Item(control),
  Separator: () => nativeContextMenuSlots(names()).Separator(),
}));
export type { ContextMenuOptions } from "@adapttable/vue/features";
