import type {
  RowReorderHandler,
  RowReorderOptions,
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
