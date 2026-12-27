/**
 * The find bar's state: whether it is open, the query, and which hit the walk
 * is on.
 *
 * It knows nothing about focus or about the rows: the hits come from
 * {@link findMatches} over whatever rows a binding holds, and the binding moves
 * focus to the current one through its grid. That keeps "where the table is
 * looking" owned by one piece of code.
 *
 * The query is shareable table state: a `find` URL param (beside `q`) reopens
 * the bar and restarts the walk at the first hit. Typing writes it through a
 * trailing debounce, never pushing history; the walk's position stays
 * ephemeral, since the receiving page's data may differ.
 */
import { adapterPage } from "../url/historyAdapter";
import { PARAM_FIND } from "../url/serialize";
import type { UrlStateAdapter } from "../url/urlStateAdapter";
import { parseTableUrlState, updateTableUrlState } from "../url/urlStateCodec";
import { URL_WRITE_DEBOUNCE_MS } from "../url/viewStateSlices";
import { stepMatch } from "./findMatches";

/**
 * The find query a URL carries for one table, trimmed; empty when there is
 * none.
 *
 * @param search - The query string, without `"?"`.
 * @param urlKey - The table's URL namespace, when several share one URL.
 * @returns The query.
 *
 * @public
 */
export function readFindQuery(search: string, urlKey?: string): string {
  const namespace = urlKey ? `${urlKey}.` : "";
  const raw = parseTableUrlState(search, namespace).get(
    `${namespace}${PARAM_FIND}`
  );
  return raw == null ? "" : raw.trim();
}

/**
 * The walk's position clamped to the hits there are: typing narrows them and
 * a row can leave the window, so the walk points at the last hit rather than
 * at nothing. `-1` when there are none.
 *
 * @param index - The walk's position.
 * @param total - How many hits there are.
 * @returns The clamped position.
 *
 * @public
 */
export function clampMatchIndex(index: number, total: number): number {
  return total === 0 ? -1 : Math.min(Math.max(index, 0), total - 1);
}

/**
 * What a find controller is configured with.
 *
 * @public
 */
export interface FindControllerOptions {
  /** Off unless the host asked for it; when false the URL is never read. */
  enabled: boolean;
  /** Where the query is stored — the browser URL or a memory store. */
  adapter: UrlStateAdapter;
  /** Namespace, when several tables share one URL (`lab.find`). */
  urlKey?: string;
}

/**
 * The find bar's state at one moment.
 *
 * @public
 */
export interface FindSnapshot {
  /** Whether the bar is showing. */
  readonly open: boolean;
  /** The current query. */
  readonly query: string;
  /** Which hit the walk is on, from zero; `-1` for none. Not yet clamped. */
  readonly index: number;
  /** The trimmed query waiting on the debounce, or `null` when none is. */
  readonly pending: string | null;
  /**
   * The deliberate move that set `index`: a new number for each step and each
   * query the URL brought, `0` while the reader types.
   */
  readonly walk: number;
}

/**
 * The find bar's controller.
 *
 * @public
 */
export interface FindController {
  /** The current state. A new object whenever anything in it changes. */
  readonly getSnapshot: () => FindSnapshot;
  /** Listen for state changes. Returns the unsubscribe. */
  readonly subscribe: (listener: () => void) => () => void;
  /** Replace the configuration — a binding calls this on every render. */
  readonly configure: (options: FindControllerOptions) => void;
  /**
   * Mark the bar mounted. Returns the teardown, which writes a query still
   * waiting on the debounce rather than dropping it.
   */
  readonly connect: () => () => void;
  /** Persist the pending query to its current URL destination. */
  readonly flush: () => void;
  /** Show or hide the bar. Hiding clears the query, as a find bar does. */
  readonly setOpen: (open: boolean) => void;
  /** Open the bar — what Ctrl/Cmd+F and a host's own button call. */
  readonly openBar: () => void;
  /** Type into the bar. A new query restarts the walk at the first hit. */
  readonly setQuery: (query: string) => void;
  /** Step the walk by `by` hits over `total`, wrapping at either end. */
  readonly step: (by: number, total: number) => void;
  /**
   * Adopt the URL's query — Saved Views, back/forward, a shared link — unless
   * a typed query is still waiting to be written. A binding calls this after
   * every render that sees the URL change.
   */
  readonly syncFromUrl: () => void;
}

/**
 * Create the find bar's controller.
 *
 * @param initial - The first configuration.
 * @returns The controller.
 *
 * @public
 */
export function createFindController(
  initial: FindControllerOptions
): FindController {
  let options = { ...initial };
  const urlQuery = (): string =>
    options.enabled
      ? readFindQuery(options.adapter.getSearch(), options.urlKey)
      : "";
  let walks = 0;
  /** The part of the state a query from the URL sets. */
  const fromLink = (query: string) =>
    query === ""
      ? { open: false, query, index: -1, walk: 0 }
      : { open: true, query, index: 0, walk: ++walks };
  const first = urlQuery();
  let snapshot: FindSnapshot = { ...fromLink(first), pending: null };
  // The last URL value already reacted to, so a query typed while the bar is
  // closed does not read as an external URL change.
  let seenUrlQuery: string | null = first;
  let pendingDestination: Pick<
    FindControllerOptions,
    "adapter" | "urlKey"
  > | null = null;
  /** The page the waiting query was typed on. */
  let pendingPage: string | undefined;
  // Queries written to an adapter that has not shown them back yet, oldest
  // first, and what it showed before them. A router's adapter holds the search
  // it was built with, so a write shows only once the route has changed.
  let unanswered: {
    readonly before: string;
    readonly written: readonly string[];
  } | null = null;
  const sameDestination = (
    left: Pick<FindControllerOptions, "adapter" | "urlKey">,
    right: Pick<FindControllerOptions, "adapter" | "urlKey">
  ): boolean =>
    left.adapter === right.adapter &&
    (left.urlKey ?? "") === (right.urlKey ?? "");
  let timer: ReturnType<typeof setTimeout> | null = null;
  let batchDepth = 0;
  let changed = false;
  const listeners = new Set<() => void>();

  const flush = (): void => {
    if (batchDepth > 0 || !changed) return;
    changed = false;
    for (const listener of listeners) listener();
  };

  const write = (patch: Partial<FindSnapshot>): void => {
    const next = { ...snapshot, ...patch };
    if (
      next.open === snapshot.open &&
      next.query === snapshot.query &&
      next.index === snapshot.index &&
      next.pending === snapshot.pending &&
      next.walk === snapshot.walk
    ) {
      return;
    }
    snapshot = next;
    changed = true;
    flush();
  };

  const batch = (run: () => void): void => {
    batchDepth += 1;
    try {
      run();
    } finally {
      batchDepth -= 1;
      flush();
    }
  };

  const persist = (
    next: string,
    destination: Pick<FindControllerOptions, "adapter" | "urlKey">
  ): void => {
    const trimmed = next.trim();
    const { adapter, urlKey } = destination;
    const shown = (): string => readFindQuery(adapter.getSearch(), urlKey);
    const before = shown();
    const current = sameDestination(destination, options);
    if (current) seenUrlQuery = trimmed;
    const namespace = urlKey ? `${urlKey}.` : "";
    const param = `${namespace}${PARAM_FIND}`;
    adapter.setSearch(
      updateTableUrlState(adapter.getSearch(), namespace, (params) => {
        if (trimmed === "") params.delete(param);
        else params.set(param, trimmed);
      }),
      // Typing must never push history. The adapter default is replace;
      // passing it keeps a custom adapter from treating silence as push.
      { push: false }
    );
    if (current && shown() === before && before !== trimmed) {
      unanswered = {
        before: unanswered?.before ?? before,
        written: [...(unanswered?.written ?? []), trimmed],
      };
    }
  };

  /**
   * Whether the URL's query is the reader's own typing on its way through the
   * router: one of their writes coming back, or the value before it.
   */
  const isOwnWrite = (fromUrl: string): boolean => {
    if (!unanswered) return false;
    const { before, written } = unanswered;
    const answered = written.lastIndexOf(fromUrl);
    if (answered === -1 && fromUrl !== before) {
      unanswered = null;
      return false;
    }
    const rest = written.slice(answered + 1);
    unanswered = rest.length === 0 ? null : { before: fromUrl, written: rest };
    if (answered !== -1) seenUrlQuery = fromUrl;
    // The same URL under the adapter the router rebuilt; what still waits is
    // written there.
    if (pendingDestination) {
      pendingDestination = { adapter: options.adapter, urlKey: options.urlKey };
    }
    return true;
  };

  /**
   * Write the query still waiting.
   *
   * @param page - The page the reader is on. A query typed on another one is
   *   let go: the address is no longer that table's.
   */
  const settlePending = (page: string | undefined): void => {
    const destination = pendingDestination;
    const value = snapshot.pending;
    if (!destination || value === null) return;
    if (timer) clearTimeout(timer);
    timer = null;
    // Release this write before calling the adapter: adapters notify
    // synchronously, and subscribers may synchronize or queue a newer query.
    batch(() => {
      pendingDestination = null;
      write({ pending: null });
      if (page === pendingPage) persist(value, destination);
    });
  };

  const flushPending = (): void => {
    if (pendingDestination)
      settlePending(adapterPage(pendingDestination.adapter));
  };

  const schedulePersist = (next: string): void => {
    pendingDestination = { adapter: options.adapter, urlKey: options.urlKey };
    write({ pending: next.trim() });
    pendingPage = adapterPage(options.adapter);
    if (timer) clearTimeout(timer);
    // The bar is still there, so the page it is on now is its own.
    timer = setTimeout(() => settlePending(pendingPage), URL_WRITE_DEBOUNCE_MS);
  };

  const setQuery = (next: string): void => {
    batch(() => {
      if (pendingDestination && !sameDestination(pendingDestination, options))
        flushPending();
      // A new query starts the walk again: staying on hit 9 of the last
      // search would land the reader somewhere unrelated.
      write({ query: next, index: next.trim() === "" ? -1 : 0, walk: 0 });
      if (!options.enabled) return;
      // Persist while the bar is open, or when clearing (closing drops the
      // param). A closed bar that receives keystrokes must not reopen itself
      // through the URL.
      if (snapshot.open || next.trim() === "") schedulePersist(next);
    });
  };

  const setOpen = (next: boolean): void => {
    batch(() => {
      // Closing clears the query, so reopening starts clean and no cell stays
      // marked behind a bar that is no longer on screen.
      if (!next) setQuery("");
      write({ open: next });
    });
  };

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    configure(next) {
      // Bindings can configure during render; URL writes belong to an effect,
      // an explicit flush, or the debounce that already owns this destination.
      if (!sameDestination(next, options)) seenUrlQuery = null;
      if ((next.urlKey ?? "") !== (options.urlKey ?? "")) unanswered = null;
      options = { ...next };
    },
    connect() {
      return flushPending;
    },
    flush: flushPending,
    setOpen,
    openBar() {
      setOpen(true);
    },
    setQuery,
    step(by, total) {
      write({ index: stepMatch(snapshot.index, total, by), walk: ++walks });
    },
    syncFromUrl() {
      if (options.enabled && isOwnWrite(urlQuery())) return;
      if (
        pendingDestination &&
        (!options.enabled || !sameDestination(pendingDestination, options))
      )
        flushPending();
      if (!options.enabled || snapshot.pending !== null) return;
      const fromUrl = urlQuery();
      const { open, query } = snapshot;
      if (fromUrl === seenUrlQuery || fromUrl === query.trim()) {
        seenUrlQuery = fromUrl;
        if (fromUrl !== "" && !open) write({ open: true });
        return;
      }
      seenUrlQuery = fromUrl;
      write(fromLink(fromUrl));
    },
  };
}
