/**
 * The view kept in a query string: what `urlState()` publishes over the
 * address, and `savedViews()` over a string in memory.
 */
import {
  createTableViewStore,
  givenUrlAdapter,
} from "@adapttable/core/binding";
import { type ReactNode, useEffect, useMemo, useState } from "react";

import {
  createMemoryAdapter,
  type UrlStateAdapter,
  useResolvedAdapter,
} from "../url/adapter";
import { FeatureStateScope } from "./featureState";
import type { FeatureProviderProps } from "./providers";
import { QUERY_STRING_VIEW, type QueryStringView } from "./urlStateKey";

/** Publish the table's query string to everything below. */
export function QueryStringScope({
  given,
  viewKey,
  children,
}: {
  readonly given: UrlStateAdapter | undefined;
  readonly viewKey: string | undefined;
  readonly children: ReactNode;
}): ReactNode {
  const adapter = useResolvedAdapter(given, true);
  const explicit = given !== undefined;
  const view = useMemo(
    (): QueryStringView => ({
      adapter,
      // The lasting adapter, not the one of this render: a router hands over
      // a new one for each address.
      given: explicit ? adapter : undefined,
      key: viewKey,
      createStore: (config, options) =>
        createTableViewStore(
          {
            adapter,
            urlKey: viewKey,
            // The server rendered the browser's own address as empty, so
            // hydration reads that too; a given adapter knows its address on
            // the server.
            serverSearch: () => (explicit ? adapter.getSearch() : ""),
          },
          config,
          options
        ),
    }),
    [adapter, explicit, viewKey]
  );
  // Tables are compared by the app's own adapter, which each of them wraps.
  const own = givenUrlAdapter(adapter);
  useEffect(() => {
    if (own === adapter) return undefined;
    return createTableViewStore(
      { adapter: own, urlKey: viewKey, serverSearch: () => "" },
      {}
    ).claimNamespace();
  }, [own, adapter, viewKey]);
  return (
    <FeatureStateScope stateKey={QUERY_STRING_VIEW} value={view}>
      {children}
    </FeatureStateScope>
  );
}

/** The view in a query string of the table's own, which no address shows. */
export function MemoryView({
  children,
}: Readonly<FeatureProviderProps>): ReactNode {
  const [memory] = useState(() => createMemoryAdapter());
  return (
    <QueryStringScope given={memory} viewKey={undefined}>
      {children}
    </QueryStringScope>
  );
}
