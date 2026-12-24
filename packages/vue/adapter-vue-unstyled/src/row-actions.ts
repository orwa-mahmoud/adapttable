/** Row actions with this kit's buttons and menu. */
import type {
  NoCall,
  RowAction,
  RowMutationHandlers,
  RowTypedFeature,
  TableFeature,
} from "@adapttable/vue";
import { extendFeature } from "@adapttable/vue/adapter";
import { rowActions as bindingRowActions } from "@adapttable/vue/features";

import { ROW_ACTIONS_DRAW } from "./rowActionsDraw";

/** The row is the table's own when the feature is written inside it. @public */
export function rowActions<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/** Host actions followed by configured Duplicate/Delete requests. @public */
export function rowActions<TRow>(
  actions?: readonly RowAction<TRow>[],
  handlers?: RowMutationHandlers<TRow>
): TableFeature<TRow>;
export function rowActions<TRow>(
  actions?: readonly RowAction<TRow>[],
  handlers?: RowMutationHandlers<TRow>
): TableFeature<TRow> {
  return extendFeature(bindingRowActions(actions, handlers), [
    ROW_ACTIONS_DRAW,
  ]);
}
