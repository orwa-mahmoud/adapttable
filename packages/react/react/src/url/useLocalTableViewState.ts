import {
  createLocalTableViewStore,
  type UseTableUrlStateResult,
} from "@adapttable/core/binding";

import type { UseTableUrlStateOptions } from "./useTableUrlState";
import { useViewStore } from "./useViewStore";

/**
 * Options for `useLocalTableViewState`: the view's defaults and the table's
 * store, without a URL.
 *
 * @public
 */
export type UseLocalTableViewStateOptions = Pick<
  UseTableUrlStateOptions,
  "defaults" | "numberExtraKeys" | "arrayExtraKeys" | "store"
>;

/**
 * A table's view state — page, sort, search, grouping and filters — held in
 * memory, with no URL to read or write. A table that uses it carries no URL
 * code; `useTableUrlState` is the same state shared through the address bar.
 *
 * @param options - Defaults, the extra keys read as numbers or arrays, and
 *   the table's store.
 * @returns The view and its mutators.
 *
 * @public
 */
export function useLocalTableViewState(
  options: UseLocalTableViewStateOptions = {}
): UseTableUrlStateResult {
  const { defaults, numberExtraKeys, arrayExtraKeys, store } = options;
  return useViewStore(
    createLocalTableViewStore,
    { defaults, numberExtraKeys, arrayExtraKeys },
    store
  );
}
