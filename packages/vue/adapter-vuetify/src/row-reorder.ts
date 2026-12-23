import type {
  NoCall,
  RowReorderHandler,
  RowReorderOptions,
  RowTypedFeature,
  TableFeature,
} from "@adapttable/vue";
import { extendFeature, slotRender } from "@adapttable/vue/adapter";
import {
  RowReorderChrome,
  rowReorderControlKey,
} from "@adapttable/vue/adapter/row-reorder";
import { rowReorder as bindingRowReorder } from "@adapttable/vue/features";
import type { MaybeRefOrGetter } from "vue";

import { vuetifyReorderSlots } from "./reorder/controls";

// Made once: a row is drawn again only when what draws it changes.
const REORDER_DRAW = /* @__PURE__ */ slotRender(
  /* @__PURE__ */ rowReorderControlKey<unknown>(),
  (props) => RowReorderChrome({ ...props, slots: vuetifyReorderSlots })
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
export {
  type RowReorderHandler,
  type RowReorderOptions,
  useRowReorder,
} from "@adapttable/vue";
