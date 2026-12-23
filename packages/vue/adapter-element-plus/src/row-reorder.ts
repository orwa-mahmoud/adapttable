import type {
  NoCall,
  RowReorderHandler,
  RowReorderOptions,
  RowTypedFeature,
  TableFeature,
} from "@adapttable/vue";
import {
  extendFeature,
  rowReorderControlKey,
  slotRender,
} from "@adapttable/vue/adapter";
import { rowReorder as bindingRowReorder } from "@adapttable/vue/features";
import { h, type MaybeRefOrGetter } from "vue";

import ElementRowReorder from "./reorder/ElementRowReorder.vue";
export {
  type RowReorderHandler,
  type RowReorderOptions,
  useRowReorder,
} from "@adapttable/vue";

// Made once: a row is drawn again only when what draws it changes.
const REORDER_DRAW = /* @__PURE__ */ slotRender(
  /* @__PURE__ */ rowReorderControlKey<unknown>(),
  (props) => h(ElementRowReorder<unknown>, { ...props })
);
/** The row is the table's own when the feature is written inside it. @public */
export function rowReorder<TRow>(...form: NoCall): RowTypedFeature<TRow>;
export function rowReorder<TRow>(
  onRowReorder: RowReorderHandler<TRow>,
  options?: MaybeRefOrGetter<RowReorderOptions<TRow> | undefined>
): TableFeature<TRow>;
export function rowReorder<TRow>(
  onRowReorder: RowReorderHandler<TRow>,
  options?: MaybeRefOrGetter<RowReorderOptions<TRow> | undefined>
): TableFeature<TRow> {
  return extendFeature(bindingRowReorder(onRowReorder, options), [
    REORDER_DRAW,
  ]);
}
