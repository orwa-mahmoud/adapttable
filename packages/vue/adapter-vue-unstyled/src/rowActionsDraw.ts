import { slotRender } from "@adapttable/vue/adapter";
import { h } from "vue";

import { NativeRowActions } from "./NativeRowActions";
import { ROW_ACTIONS_CONTROL } from "./rowActionsSlot";

/**
 * Row actions and row pinning share one native control. Made once: a row is
 * drawn again only when what draws it changes.
 */
export const ROW_ACTIONS_DRAW = /* @__PURE__ */ slotRender(
  ROW_ACTIONS_CONTROL,
  (props) => h(NativeRowActions<unknown>, props)
);
