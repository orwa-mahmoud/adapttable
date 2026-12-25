/**
 * View-state stores that read and write a query string: one for each address
 * and namespace, made the first time it is asked for.
 *
 * `useTableUrlState` keeps its view in one, and `urlState()` and
 * `savedViews()` bring them to a table, which without either keeps its view in
 * memory and never reaches them.
 */
import {
  getHistoryAdapter,
  stableKey,
  type TableViewState,
  type TableViewStateConfig,
  type TableViewStore,
  type UrlStateAdapter,
} from "@adapttable/core";
import {
  createLocalTableViewStore,
  createTableViewStore,
  type TableStore,
} from "@adapttable/core/binding";

/** Address-backed view stores, and how a view moves into one. */
export interface UrlViewStores {
  /** The store of an address and a namespace. */
  readonly storeFor: (
    adapter: UrlStateAdapter,
    key: string | undefined
  ) => TableViewStore;
  /** Whether a store holds nothing but the table's defaults. */
  readonly isBlank: (
    store: TableViewStore,
    config: TableViewStateConfig
  ) => boolean;
  /** Set a store to a view, field by field, as one change. */
  readonly carry: (view: TableViewState, to: TableViewStore) => void;
}

/**
 * Make a table's address-backed view stores.
 *
 * @param tableStore - The table's store, which scopes the view state.
 */
export function createUrlViewStores(
  tableStore: () => TableStore | undefined
): UrlViewStores {
  const stores = new Map<
    UrlStateAdapter,
    Map<string | undefined, TableViewStore>
  >();
  return {
    storeFor(adapter, key) {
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
          {},
          { store: tableStore() }
        );
        namespaces.set(key, store);
      }
      return store;
    },
    isBlank: (store, config) =>
      stableKey(store.getSnapshot()) ===
      stableKey(createLocalTableViewStore(config).getSnapshot()),
    carry(view, to) {
      const held = to.getSnapshot();
      const differs = (name: keyof TableViewState): boolean =>
        stableKey(held[name]) !== stableKey(view[name]);
      const move = (): void => {
        if (differs("limit")) to.setLimit(view.limit);
        if (differs("search")) to.setSearch(view.search);
        if (differs("extra")) {
          to.clearExtras();
          to.setExtras(view.extra);
        }
        if (differs("filterTree")) to.setFilterTree(view.filterTree);
        if (differs("sortLevels")) to.setSortLevels(view.sortLevels);
        if (differs("groupBy")) to.setGroupBy(view.groupBy);
        if (differs("groupAggregateOverrides"))
          to.setGroupAggregateOverrides(view.groupAggregateOverrides);
        // Last: every other change starts the list from its first page.
        if (to.getSnapshot().page !== view.page) to.setPage(view.page);
      };
      const store = tableStore();
      if (store) store.batch(move);
      else move();
    },
  };
}
