import type {
  NoCall,
  RowAction,
  RowMutationHandlers,
  RowTypedFeature,
  TableFeature,
} from "@adapttable/vue";
import { extendFeature } from "@adapttable/vue/adapter";
import { rowActions as bindingRowActions } from "@adapttable/vue/features";

import { shadcnRowActionsRender } from "./rows/render";

/** The row is the table's own when the feature is written inside it. @public */
export function rowActions<TRow>(...form: NoCall): RowTypedFeature<TRow>;
export function rowActions<TRow>(
  actions?: readonly RowAction<TRow>[],
  handlers?: RowMutationHandlers<TRow>
): TableFeature<TRow>;
export function rowActions<TRow>(
  actions?: readonly RowAction<TRow>[],
  handlers?: RowMutationHandlers<TRow>
): TableFeature<TRow> {
  return extendFeature(bindingRowActions(actions, handlers), [
    shadcnRowActionsRender,
  ]);
}
