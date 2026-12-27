/** Row actions remain host requests; a kit supplies every visible control. */
import { ACTIONS_COLUMN_KEY, type RowAction } from "@adapttable/core";
import {
  coreRowActions,
  resolveDisabledReason,
  withRowMutationActions,
} from "@adapttable/core/binding";
import type {
  FeatureMountContext,
  NoCall,
  RowTypedFeature,
  TableFeature,
} from "@adapttable/vue";
import { computed, onScopeDispose, watchEffect } from "vue";

import { rowActionControls } from "../rows/rowActionControls";
import {
  type RowMutationHandlers,
  useRowMutations,
} from "../rows/rowMutations";
import { useDrawnControls } from "../store";
export type { RowActionsModel } from "../layout/modelChannels";
export { ROW_ACTIONS_MODEL, rowActionsModelKey } from "../layout/modelChannels";
export type {
  RowMutationHandlers,
  RowMutationsState,
  UseRowMutationsOptions,
} from "../rows/rowMutations";
export { useRowMutations } from "../rows/rowMutations";
export type { ActionConfirm, RowAction, TableLabels } from "@adapttable/core";
import { rowActionsModelKey } from "../layout/modelChannels";
function useRowActions<TRow>(context: FeatureMountContext<TRow>): void {
  let disposed = false;
  onScopeDispose(() => {
    disposed = true;
  });
  const options = computed(
    () =>
      context.options.value as RowMutationHandlers<TRow> & {
        rowActions?: readonly RowAction<TRow>[];
      }
  );
  const drawn = useDrawnControls(context.active);
  const mutations = useRowMutations<TRow>(() => ({
    ...options.value,
    labels: context.table.labels,
  }));
  const invokeHost = (key: string, row: TRow): unknown => {
    if (disposed || !context.active.value) return;
    const current = options.value.rowActions?.find((item) => item.key === key);
    // A confirmation may be answered after the host declared the action anew:
    // it runs as it is declared now, if it still may.
    if (
      current?.isHidden?.(row) === true ||
      current?.isDisabled?.(row) === true ||
      resolveDisabledReason(current?.disabledReason?.(row)) !== undefined
    )
      return;
    return current?.onClick?.(row);
  };
  // The declared actions alone: the options object is rebuilt with the data.
  const declaredActions = computed(() => options.value.rowActions);
  // An action without a handler (one that opens the row form) stays without
  // one, so the table can tell it apart and drop it where there is no form.
  const hostActions = computed(() =>
    declaredActions.value?.map((action) =>
      action.onClick === undefined
        ? action
        : { ...action, onClick: (row: TRow) => invokeHost(action.key, row) }
    )
  );
  watchEffect(
    () => {
      const merged = withRowMutationActions({
        host: hostActions.value,
        mutations: mutations.value.actions,
        actionsHidden: context.table.layout.value.isHidden(ACTIONS_COLUMN_KEY),
      });
      // Drawn from the first draw, a server's too: the controls stay off until
      // the table is mounted.
      context.state.set(
        rowActionsModelKey<TRow>(),
        drawn.value
          ? {
              ...mutations.value,
              ...merged,
              hostActions: hostActions.value ?? [],
            }
          : undefined
      );
    },
    { flush: "sync" }
  );
}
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
  const base = coreRowActions<TRow>(actions, handlers);
  return {
    id: base.id,
    labels: base.labels,
    apply: (input) => ({ ...base.apply?.(input), rowActionControls }),
    mount: useRowActions,
  };
}
export type {
  RowActionControl,
  RowActionControlsInput,
  RowActionControlsProjector,
} from "../layout/modelChannels";
export { rowActionControls } from "../rows/rowActionControls";
export type { RowMutationAction } from "../rows/rowMutations";
export type {
  ActionAiOptions,
  ConfirmHandler,
  ConfirmRequest,
} from "@adapttable/core";
