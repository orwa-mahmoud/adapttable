import type { TableSource } from "@adapttable/core";
import { createLocalTableViewStore } from "@adapttable/core/binding";

import { useFeatureState } from "../features/featureState";
import { QUERY_STRING_VIEW } from "../features/urlStateKey";
import { useViewStore } from "../url/useViewStore";
import {
  type UseFrontendDataOptions,
  useFrontendPagination,
  useFrontendTier,
} from "./useFrontendData";

/**
 * A table's rows, with the view in the query string a feature keeps it in, or
 * in memory. While a source serves the rows this one stays in memory.
 *
 * @param options - The data and its view options.
 * @returns A `TableSource` over the in-memory data.
 */
export function useTableRows<TRow>(
  options: UseFrontendDataOptions<TRow>
): TableSource<TRow> {
  const paginationMode = useFrontendPagination(options);
  const view = useFeatureState(QUERY_STRING_VIEW);
  const { defaults, numberExtraKeys, arrayExtraKeys, store } = options;
  const create =
    options.active === false
      ? createLocalTableViewStore
      : (view?.createStore ?? createLocalTableViewStore);
  const state = useViewStore(
    create,
    { defaults, numberExtraKeys, arrayExtraKeys, paginationMode },
    store
  );
  return useFrontendTier(options, state, paginationMode);
}
