/**
 * A row changed underneath an open editor.
 *
 * The table does not own the data, so it cannot merge. It can keep what the
 * reader typed, take the incoming value, or ask. The reconciler lives in
 * `@adapttable/core` and loads when an edit first opens; this composable
 * subscribes to it.
 */
import type { EditConflictState } from "@adapttable/core";
import {
  createDeferredEditConflictStore,
  editConflictView,
} from "@adapttable/core/editing";
import { computed, type ComputedRef } from "vue";

import { useExternalStore } from "../store";
import { followRowRekeyMoves, injectTableStore } from "../tableStore";

/**
 * Headless conflict state, as a computed ref. Inert until
 * `EditConflictState.reconcile` sees a live row that disagrees with the open
 * editor. Inside a table, the state follows its rows through a rekey.
 *
 * @returns The conflict state.
 *
 * @public
 */
export function useEditConflict<TRow>(): ComputedRef<EditConflictState<TRow>> {
  const table = injectTableStore();
  const store = createDeferredEditConflictStore<TRow>({ store: table });
  followRowRekeyMoves(table, store);
  const snapshot = useExternalStore(store);
  return computed(() => editConflictView(store, snapshot.value));
}
