import {
  extendFeature,
  rowReorderControlKey,
  type RowReorderFactory,
  type RowTypedFactory,
  slotRender,
} from "@adapttable/vue/adapter";
import { rowReorder as bindingRowReorder } from "@adapttable/vue/features";
import { h } from "vue";

import VuesticRowReorder from "./reorder/VuesticRowReorder.vue";
export {
  type RowReorderHandler,
  type RowReorderOptions,
  useRowReorder,
} from "@adapttable/vue";

// Made once: a row is drawn again only when what draws it changes.
const REORDER_DRAW = /* @__PURE__ */ slotRender(
  /* @__PURE__ */ rowReorderControlKey<unknown>(),
  (props) => h(VuesticRowReorder<unknown>, { ...props })
);
/** Row reorder with this kit's drag handle, move buttons and move menu. @public */
export const rowReorder = ((onRowReorder, options) =>
  extendFeature(bindingRowReorder(onRowReorder, options), [
    REORDER_DRAW,
  ])) satisfies RowReorderFactory as RowTypedFactory<RowReorderFactory>;
