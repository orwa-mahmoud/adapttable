import type {
  NoCall,
  RowAction,
  RowMutationHandlers,
  RowTypedFeature,
  TableFeature,
} from "@adapttable/vue";
import { extendFeature, slotRender } from "@adapttable/vue/adapter";
import { rowActions as bindingRowActions } from "@adapttable/vue/features";
import { h } from "vue";

import { HeadlessRowActions } from "./controls/HeadlessRowActions";
import { rowActionsControlKey } from "./rowActionsSlot";

/** The row is the table's own when the feature is written inside it. @public */
export function rowActions<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/** The host owns actions; the kit contributes their optional native presentation. */
export function rowActions<TRow>(
  actions?: readonly RowAction<TRow>[],
  handlers?: RowMutationHandlers<TRow>
): TableFeature<TRow>;
export function rowActions<TRow>(
  actions?: readonly RowAction<TRow>[],
  handlers?: RowMutationHandlers<TRow>
): TableFeature<TRow> {
  return extendFeature(bindingRowActions(actions, handlers), [
    slotRender(rowActionsControlKey<TRow>(), (props) =>
      h(HeadlessRowActions<TRow>, props)
    ),
  ]);
}
