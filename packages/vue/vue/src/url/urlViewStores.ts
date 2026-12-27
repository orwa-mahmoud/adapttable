/**
 * View-state stores that read and write a query string: one for each address
 * and namespace, made the first time it is asked for.
 */
import {
  getHistoryAdapter,
  type TableViewStateConfig,
  type TableViewStore,
  type UrlStateAdapter,
} from "@adapttable/core";
import {
  createTableViewStore,
  type TableStore,
} from "@adapttable/core/binding";

/**
 * The store of an address and a namespace. A new one reads the address as the
 * configuration says: a list that loads more has no page in it.
 */
export type UrlViewStoreFor = (
  adapter: UrlStateAdapter,
  key: string | undefined,
  config: TableViewStateConfig
) => TableViewStore;

/**
 * Make the address-backed view stores of one table.
 *
 * @param tableStore - The table's store, which scopes the view state.
 */
export function urlViewStoreFor(
  tableStore: () => TableStore | undefined
): UrlViewStoreFor {
  const stores = new Map<
    UrlStateAdapter,
    Map<string | undefined, TableViewStore>
  >();
  return (adapter, key, config) => {
    let namespaces = stores.get(adapter);
    if (!namespaces) {
      namespaces = new Map();
      stores.set(adapter, namespaces);
    }
    let store = namespaces.get(key);
    if (!store) {
      store = createTableViewStore(
        {
          adapter,
          urlKey: key,
          // The browser's own address is one the server did not know.
          serverSearch: () =>
            adapter === getHistoryAdapter() ? "" : adapter.getSearch(),
        },
        config,
        { store: tableStore() }
      );
      namespaces.set(key, store);
    }
    return store;
  };
}
