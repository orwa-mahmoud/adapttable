import {
  type ExtraFilters,
  type ResolvedPaginationMode,
  type TableQueryParams,
  type TableViewState,
  type TableViewStateConfig,
} from "@adapttable/core";
import {
  createTableViewStore,
  givenUrlAdapter,
  type TableStore,
  type UseTableUrlStateResult,
} from "@adapttable/core/binding";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { useKept } from "../hooks/useKept";
import { type UrlStateAdapter, useResolvedAdapter } from "./adapter";
import { viewStateResult } from "./viewStateResult";
export type { UseTableUrlStateResult } from "@adapttable/core/binding";

/**
 * Options for `useTableUrlState`.
 *
 * @public
 */
export interface UseTableUrlStateOptions {
  /**
   * URL-state backend. Defaults to the browser History API. Supply a
   * router-specific adapter (react-router / Next.js) to integrate with an
   * existing navigation stack.
   */
  urlAdapter?: UrlStateAdapter;
  /**
   * When `false`, state is kept in a component-local memory store instead
   * of the URL — the table still works fully, it just isn't shareable.
   * Defaults to `true`.
   */
  urlSync?: boolean;
  /** Initial values applied when the URL has no value for a key. */
  defaults?: Partial<TableQueryParams> & { extra?: ExtraFilters };
  /** Extra-filter keys whose values are parsed as numbers. */
  numberExtraKeys?: readonly string[];
  /** Extra-filter keys whose values are comma-separated arrays. */
  arrayExtraKeys?: readonly string[];
  /**
   * The table's store to keep the view state in, beside the table's other
   * state; a store of its own when absent.
   */
  store?: TableStore;
  /**
   * Namespace for this table's URL params, so multiple tables can share one
   * URL without colliding. With `urlKey="left"` the params become
   * `left.q`, `left.page`, `left.f_status`, … Omit for the bare keys.
   */
  urlKey?: string;
}

/**
 * Headless URL-synced table state. Keeps page / limit / search / sort and
 * an arbitrary `extra` filter bag in the query string (or a local store
 * when disabled), so reloads, shared links, and back/forward all restore
 * the exact slice. Decoupled from any router via `UrlStateAdapter`.
 *
 * A subscription to `@adapttable/core`'s table view-state store, which owns
 * the reads, the defaults and the writes.
 *
 * `defaults` apply only while the URL is silent about a key. When the user
 * explicitly clears a defaulted value (clearing the search, removing a
 * filter chip, clear-all), the hook records the clearing as an EMPTY-valued
 * param (`q=`, `sortBy=`, `f_status=`) so the default does not instantly
 * resurrect. Without a default for the key the param is simply deleted, so
 * URLs stay clean in the common case.
 *
 * @param options - See {@link UseTableUrlStateOptions}.
 * @returns The current state and its setters.
 *
 * @public
 */
export function useTableUrlState(
  options: UseTableUrlStateOptions = {}
): UseTableUrlStateResult {
  return useTableUrlStateFor(options);
}

/**
 * {@link useTableUrlState} for a source that knows how it loads rows: an
 * infinite source keeps `page` and `limit` out of the URL.
 *
 * @param options - See {@link UseTableUrlStateOptions}.
 * @param paginationMode - The source's resolved mode.
 * @returns The current state and its setters.
 */
export function useTableUrlStateFor(
  options: UseTableUrlStateOptions,
  paginationMode?: ResolvedPaginationMode
): UseTableUrlStateResult {
  const {
    urlAdapter,
    urlSync,
    defaults,
    numberExtraKeys,
    arrayExtraKeys,
    urlKey,
    store: tableStore,
  } = options;
  const resolved = useResolvedAdapter(urlAdapter, urlSync ?? true);
  const explicit = urlAdapter !== undefined;
  const config: TableViewStateConfig = {
    defaults,
    numberExtraKeys,
    arrayExtraKeys,
    paginationMode,
  };
  // The store is created once per backend; later configuration reaches it
  // through `configure`, which keeps every unchanged value's identity.
  const [initialConfig] = useState(config);
  const store = useMemo(
    () =>
      createTableViewStore(
        {
          adapter: resolved,
          urlKey,
          // Server snapshot: with the default (history) adapter the server
          // rendered from an empty memory store, so hydration must read ""
          // too — the real URL applies right after hydration. An EXPLICIT
          // adapter is assumed to be SSR-consistent (e.g. a router adapter
          // that knows the request URL).
          serverSearch: () => (explicit ? resolved.getSearch() : ""),
        },
        initialConfig,
        { store: tableStore }
      ),
    [resolved, urlKey, explicit, initialConfig, tableStore]
  );
  store.configure(config);
  const state: TableViewState = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot
  );

  // Two tables on one adapter without distinct urlKeys silently clobber each
  // other's params — the store warns in development.
  useEffect(() => store.claimNamespace(), [store]);
  // Tables are compared by the app's own adapter, which each of them wraps.
  const given = givenUrlAdapter(resolved);
  useEffect(() => {
    if (given === resolved) return undefined;
    return createTableViewStore(
      { adapter: given, urlKey, serverSearch: () => "" },
      {}
    ).claimNamespace();
  }, [given, resolved, urlKey]);

  return useKept(viewStateResult(state, store));
}
