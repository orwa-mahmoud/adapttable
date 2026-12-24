/**
 * The injectable seam that decouples AdaptTable's URL-synced state from
 * any particular router. A `UrlStateAdapter` is a tiny store over the
 * current query string; the table reads it via `useSyncExternalStore`
 * and writes through it.
 *
 * The adapters themselves — History API and in-memory — live in
 * `@adapttable/core`. This module adds the hook that resolves one per
 * piece of URL state.
 */

import { createMemoryAdapter, type UrlStateAdapter } from "@adapttable/core";
import { useEffect, useState } from "react";

export type { UrlStateAdapter } from "@adapttable/core";
export {
  createHistoryAdapter,
  createMemoryAdapter,
  getHistoryAdapter,
} from "@adapttable/core";

import { forwardUrlAdapter, resolveUrlAdapter } from "@adapttable/core/binding";

export { resetHistoryAdapter } from "@adapttable/core/binding";

/** One adapter for a hook's lifetime, forwarding to the newest one given. */
interface LastingAdapter extends UrlStateAdapter {
  /** Read and write through this adapter from now on. */
  use: (adapter: UrlStateAdapter) => void;
  /** Hear the current adapter; returns the release. */
  follow: () => () => void;
}

/** What each lasting adapter forwards to. */
const forwardsTo = /* @__PURE__ */ new WeakMap<
  UrlStateAdapter,
  UrlStateAdapter
>();

/** The app's own adapter behind the one a hook resolved. */
export function givenAdapter(adapter: UrlStateAdapter): UrlStateAdapter {
  return forwardsTo.get(adapter) ?? adapter;
}

function createLastingAdapter(first: UrlStateAdapter): LastingAdapter {
  let current = first;
  let heard = first.getSearch();
  const listeners = new Set<() => void>();
  /** Say what this one forwards to, here and to core's saved views. */
  const forward = (adapter: UrlStateAdapter): void => {
    forwardsTo.set(lasting, adapter);
    forwardUrlAdapter(lasting, adapter);
  };
  const lasting: LastingAdapter = {
    getSearch: () => current.getSearch(),
    setSearch: (search, options) => {
      current.setSearch(search, options);
    },
    subscribe(onChange) {
      // Each subscription is its own, though two may pass one function.
      const listener = () => {
        onChange();
      };
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    use(adapter) {
      current = adapter;
      forward(adapter);
    },
    follow() {
      const tell = () => {
        heard = current.getSearch();
        for (const listener of [...listeners]) listener();
      };
      // A router's adapter says nothing itself: a new one is the news, and a
      // part of the table that kept its props hears it from this call.
      if (current.getSearch() !== heard) tell();
      return current.subscribe(tell);
    },
  };
  forward(first);
  return lasting;
}

/**
 * Resolve which `UrlStateAdapter` a URL-synced hook should use: an
 * explicit `adapter` wins; otherwise the shared history adapter in the
 * browser, or a stable per-hook memory adapter when disabled or under SSR.
 *
 * A router integration builds a new adapter for each address. The hook hands
 * back one adapter that forwards to the newest, so state kept beside the
 * address (an infinite list's loaded pages) outlives a navigation.
 *
 * @param adapter - Optional explicit adapter (router integration).
 * @param enabled - When false, always use the local memory adapter.
 * @returns The adapter to read/write the query string through.
 *
 * @public
 */
export function useResolvedAdapter(
  adapter: UrlStateAdapter | undefined,
  enabled: boolean
): UrlStateAdapter {
  // A per-hook memory adapter, created once, used when disabled or SSR.
  const [memory] = useState(() => createMemoryAdapter());
  const resolved = resolveUrlAdapter(adapter, enabled, memory);
  // An adapter another hook of the table already resolved lasts by itself.
  const rebuilt = enabled && adapter !== undefined && !forwardsTo.has(adapter);
  const [lasting] = useState(() => createLastingAdapter(resolved));
  if (rebuilt) lasting.use(resolved);
  const given = rebuilt ? resolved : undefined;
  useEffect(() => (given ? lasting.follow() : undefined), [lasting, given]);
  return rebuilt ? lasting : resolved;
}
