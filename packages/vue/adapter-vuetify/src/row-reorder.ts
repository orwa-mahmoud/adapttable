import {
  extendFeature,
  type RowReorderFactory,
  type RowTypedFactory,
  slotRender,
} from "@adapttable/vue/adapter";
import {
  RowReorderChrome,
  rowReorderControlKey,
} from "@adapttable/vue/adapter/row-reorder";
import { rowReorder as bindingRowReorder } from "@adapttable/vue/features";

import { useClassNames } from "./classNamesContext";
import { vuetifyReorderSlots } from "./reorder/controls";

// Made once: a row is drawn again only when what draws it changes.
const REORDER_DRAW = /* @__PURE__ */ slotRender(
  /* @__PURE__ */ rowReorderControlKey<unknown>(),
  (props) =>
    RowReorderChrome({
      ...props,
      classNames: { ...useClassNames().value },
      slots: vuetifyReorderSlots,
    })
);

/** Row reorder with this kit's drag handle, move buttons and move menu. @public */
export const rowReorder = ((onRowReorder, options) =>
  extendFeature(bindingRowReorder(onRowReorder, options), [
    REORDER_DRAW,
  ])) satisfies RowReorderFactory as RowTypedFactory<RowReorderFactory>;
export {
  type RowReorderHandler,
  type RowReorderOptions,
  useRowReorder,
} from "@adapttable/vue";
