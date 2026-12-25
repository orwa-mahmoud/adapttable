/** The React side of a table's view-state store, wherever the store keeps it. */
import type { TableViewStateConfig } from "@adapttable/core";
import type {
  TableStore,
  TableViewStore,
  UseTableUrlStateResult,
} from "@adapttable/core/binding";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { useKept } from "../hooks/useKept";
import { viewStateResult } from "./viewStateResult";

/**
 * Create a view store once per backend and subscribe to it.
 *
 * @param create - Makes the store; a new function is a new backend.
 * @param config - Defaults, the extra keys' types and the pagination mode.
 * @param tableStore - The table's store to keep the view in, if any.
 * @returns The view and its mutators.
 */
export function useViewStore(
  create: (
    config: TableViewStateConfig,
    options: { readonly store?: TableStore }
  ) => TableViewStore,
  config: TableViewStateConfig,
  tableStore: TableStore | undefined
): UseTableUrlStateResult {
  // Later configuration reaches the store through `configure`, which keeps
  // every unchanged value's identity.
  const [initialConfig] = useState(config);
  const store = useMemo(
    () => create(initialConfig, { store: tableStore }),
    [create, initialConfig, tableStore]
  );
  store.configure(config);
  const state = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot
  );
  // Two tables on one adapter without distinct keys silently clobber each
  // other's params: the store warns in development.
  useEffect(() => store.claimNamespace(), [store]);
  return useKept(viewStateResult(state, store));
}
