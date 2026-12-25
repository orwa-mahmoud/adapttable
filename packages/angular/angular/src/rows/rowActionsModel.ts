/**
 * The host's row actions over a live table. `rowActions()` carries this
 * function, so a table without row actions never loads it.
 */
import { ACTIONS_COLUMN_KEY, type RowAction } from "@adapttable/core";
import {
  type MergedRowActions,
  type RowMutationsState,
  withRowMutationActions,
} from "@adapttable/core/binding";
import { computed, type Injector, type Signal } from "@angular/core";

import type { DataTable } from "../dataTable";
import { injectRowMutations, type RowMutationHandlers } from "./rowMutations";

/** What `rowActions()` writes. */
interface RowActionsPatch<TRow> extends RowMutationHandlers<TRow> {
  readonly rowActions?: RowAction<TRow>[];
}

/** The live actions of a table, before pinning adds its own. @public */
export interface RowActionsRuntime<TRow> {
  /** Adding, duplicating and deleting rows, when the host handles any. */
  readonly mutations: Signal<RowMutationsState<TRow>> | undefined;
  /** The actions column's list. */
  readonly merged: Signal<MergedRowActions<TRow>>;
}

/**
 * Runs the host's row actions over a table.
 *
 * @param table - The headless table.
 * @param options - The merged feature options.
 * @param injector - The injector whose lifetime the actions follow.
 * @returns The live actions; see {@link RowActionsRuntime}.
 *
 * @public
 */
export function rowActionsModel<TRow>(
  table: Pick<DataTable<TRow>, "labels" | "layout">,
  options: Readonly<Record<string, unknown>>,
  injector: Injector
): RowActionsRuntime<TRow> {
  const patch = options as RowActionsPatch<TRow>;
  const { onAddRow, onDuplicateRow, onDeleteRow, confirmDeleteRow } = patch;
  const mutations =
    onAddRow === undefined &&
    onDuplicateRow === undefined &&
    onDeleteRow === undefined
      ? undefined
      : injectRowMutations<TRow>(
          computed(() => ({
            onAddRow,
            onDuplicateRow,
            onDeleteRow,
            confirmDeleteRow,
            labels: table.labels(),
          })),
          { injector }
        );
  return {
    mutations,
    merged: computed(() =>
      withRowMutationActions({
        host: patch.rowActions,
        mutations: mutations?.().actions ?? [],
        actionsHidden: table.layout().isHidden(ACTIONS_COLUMN_KEY),
      })
    ),
  };
}
