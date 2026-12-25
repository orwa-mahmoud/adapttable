/**
 * The seam between a table and the feature that keeps its view in a query
 * string. The key lives outside the feature, so the table reads it without
 * importing any address code.
 */
import type { TableViewStateConfig } from "@adapttable/core";
import {
  featureStateKey,
  type TableStore,
  type TableViewStore,
} from "@adapttable/core/binding";

import type { UrlStateAdapter } from "../url/adapter";
import type { UrlSliceOptions } from "../url/useUrlSlice";
import { useFeatureState } from "./featureState";

/** Makes the store a table's view is kept in. */
export type CreateViewStore = (
  config: TableViewStateConfig,
  options: { readonly store?: TableStore }
) => TableViewStore;

/**
 * Where a table's view is kept, when that is a query string.
 *
 * @public
 */
export interface QueryStringView {
  /** The query string: the address, or one in memory. One for the whole table. */
  readonly adapter: UrlStateAdapter;
  /**
   * The adapter as it was given; absent for the browser's own address, whose
   * first render on the server knows no query string.
   */
  readonly given?: UrlStateAdapter;
  /** What stands before each of the table's names in it. */
  readonly key?: string;
  /** Makes the view store that reads and writes it. */
  readonly createStore: CreateViewStore;
}

/** The query string the view is kept in; absent, the view is in memory. */
export const QUERY_STRING_VIEW =
  /* @__PURE__ */ featureStateKey<QueryStringView>("query-string-view");

/**
 * Where a feature of this table keeps a slice of the view: in the table's
 * query string, or in memory while the table has none.
 *
 * @returns The options every slice hook takes.
 */
export function useViewSliceOptions(): UrlSliceOptions {
  const view = useFeatureState(QUERY_STRING_VIEW);
  return {
    urlAdapter: view?.given,
    urlSync: view !== undefined,
    urlKey: view?.key,
  };
}
