/**
 * What `urlState()` and `savedViews()` bring to a table: view stores over a
 * query string, and how the table's view moves into one. A table without
 * either keeps its view in memory and never reaches them.
 */
import {
  stableKey,
  type TableViewState,
  type TableViewStateConfig,
  type TableViewStore,
} from "@adapttable/core";
import {
  createLocalTableViewStore,
  type TableStore,
} from "@adapttable/core/binding";

import { type UrlViewStoreFor, urlViewStoreFor } from "./urlViewStores";

/** Address-backed view stores, and how a view moves into one. */
export interface UrlViewStores {
  /** The store of an address and a namespace. */
  readonly storeFor: UrlViewStoreFor;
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
  return {
    storeFor: urlViewStoreFor(tableStore),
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
