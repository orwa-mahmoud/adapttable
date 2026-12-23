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
    slotRender(rowReorderControlKey<TRow>(), (props) =>
      RowReorderChrome({ ...props, slots: vuetifyReorderSlots })
    ),
  ]);
}
export {
  type RowReorderHandler,
  type RowReorderOptions,
  useRowReorder,
} from "@adapttable/vue";
