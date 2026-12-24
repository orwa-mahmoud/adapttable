/**
 * The table's view state — page, limit, search, sort, grouping, filters and
 * every opt-in slice beside them — held in a store over a `UrlStateAdapter`.
 *
 * The store is separate from the engine on purpose: a server-data table has
 * no engine, and its view state is the same. A binding subscribes to it
 * (`useSyncExternalStore` in React) and calls its mutators; a host still
 * plugs state in through the adapter it hands the table.
 *
 * Every snapshot is cached by the query string it was read from and by the
 * configuration it was read with, so a binding that reads it twice in one
 * render gets the same object, and a value whose inputs did not change keeps
 * its identity across renders.
 */
import type { ExtraFilters } from "../contracts/columns";
import type { QueryFilterGroup } from "../contracts/query";
import {
  type GroupAggregateOverrides,
  parseGroupAggregateOverrides,
  serializeGroupAggregateOverrides,
} from "../grouping/groupAggregateUrlCodec";
import { sameGroupBy } from "../grouping/groupKeys";
import { viewStoreActions } from "../state/localViewStore";
import {
  createTableStore,
  type StoreWriter,
  type TableStore,
} from "../state/tableStore";
import {
  configureView,
  keepLoadedPages,
  replaceOverrides,
  sameSortLevels,
  sameViewConfig,
  shallowEqual,
  type TableViewState,
  type TableViewStateConfig,
  VIEW_CONFIG,
  VIEW_OVERRIDES,
  VIEW_WRITTEN,
  type ViewOverrides,
  viewStateReader,
} from "../state/viewState";
import type { TableStateMutators } from "../tableStateMutators";
import { devWarn } from "../utils/devWarn";
import { joinListParam, splitListParam } from "../utils/listParam";
import { memoLast } from "../utils/memoLast";
import { sameItems } from "../utils/sameItems";
import { stableKey } from "../utils/stableKey";
import { adapterPage } from "./historyAdapter";
import { holdScreenState, type ScreenStateHolder } from "./screenState";
import {
  FILTER_PREFIX,
  isEmptyFilterValue,
  PARAM_GROUP_AGGREGATES,
  PARAM_GROUP_BY,
  PARAM_LIMIT,
  PARAM_PAGE,
  PARAM_SEARCH,
  PARAM_SORT_BY,
  PARAM_SORT_DIR,
  readExtra,
  readFilterTreeParam,
  readLimit,
  readPage,
  readSortDir,
  readSortLevels,
  writeExtra,
  writeFilterTreeParam,
  writeSortLevels,
} from "./serialize";
import type { UrlStateAdapter } from "./urlStateAdapter";
import { parseTableUrlState, proposeTableUrlState } from "./urlStateCodec";

/* ── Shared plumbing ───────────────────────────────────────────────── */

/**
 * Where a view-state store reads and writes.
 *
 * @public
 */
export interface ViewStateSource {
  /** The adapter the store reads and writes — already resolved. */
  readonly adapter: UrlStateAdapter;
  /**
   * Namespace for this table's params, so several tables share one URL
   * (`left.q`, `right.page`, …). Omit for the bare keys.
   */
  readonly urlKey?: string;
  /**
   * The query string a server render read, for hydration. Omit and the
   * server snapshot reads `""` — the default history adapter hydrates from
   * an empty store and applies the real URL right after.
   */
  readonly serverSearch?: () => string;
}

/**
 * What a binding subscribes to.
 *
 * @public
 */
export interface ViewStateSubscription<TSnapshot> {
  /** The current value, the same object until something it reads changes. */
  readonly getSnapshot: () => TSnapshot;
  /** The value a server render produced, for hydration. */
  readonly getServerSnapshot: () => TSnapshot;
  /** Listen for changes. Returns the unsubscribe. */
  readonly subscribe: (listener: () => void) => () => void;
}

/** Say in development that a change is on screen and not in the URL. */
function warnNoRoom(ns: string): void {
  devWarn(
    `a table's state has no room in the URL (namespace "${ns || "(bare)"}"): the last change stays on screen, but a reload, a shared link or a saved view will not have it.`
  );
}

function namespaceOf(urlKey: string | undefined): string {
  return urlKey ? `${urlKey}.` : "";
}

/* ── Table query state ─────────────────────────────────────────────── */

export type { TableViewState, TableViewStateConfig } from "../state/viewState";

/**
 * The table's view state and every change a reader can make to it.
 *
 * @public
 */
export interface TableViewStore
  extends
    ViewStateSubscription<TableViewState>,
    Omit<TableStateMutators, "sortLevels"> {
  /** Replace the configuration. A value-for-value equal one changes nothing. */
  readonly configure: (config: TableViewStateConfig) => void;
  /**
   * Record that a table reads this namespace, warning in development when a
   * second one does on the same adapter. Returns the release.
   */
  readonly claimNamespace: () => () => void;
  /** Narrowed from the optional mutator every view-state store has. */
  setFilterTree: (tree: QueryFilterGroup | undefined) => void;
  /** Narrowed from the optional mutator every view-state store has. */
  initializeGroupBy: (keys: readonly string[]) => void;
  /** Narrowed from the optional mutator every view-state store has. */
  setGroupAggregateOverrides: (overrides: GroupAggregateOverrides) => void;
}

/** Mounted namespaces per adapter, for the duplicate-urlKey dev warning. */
const namespaceRegistry = /* @__PURE__ */ new WeakMap<
  UrlStateAdapter,
  Map<string, number>
>();

/** Stable default for the key registries. */
const NO_KEYS: readonly string[] = [];

type Overrides = { -readonly [K in keyof ViewOverrides]: ViewOverrides[K] };

/**
 * The extra bag a URL's filter params describe: each parsed value, and an
 * empty marker for a param that is present but holds no value the keys
 * accept — that param clears its default.
 */
function extraFromParams(
  params: URLSearchParams,
  ns: string,
  config: TableViewStateConfig
): ExtraFilters | undefined {
  const parsed = readExtra(
    params,
    config.numberExtraKeys ?? NO_KEYS,
    config.arrayExtraKeys ?? NO_KEYS,
    ns
  );
  const prefix = ns + FILTER_PREFIX;
  let extra: ExtraFilters | undefined;
  params.forEach((_, key) => {
    if (!key.startsWith(prefix)) return;
    const bare = key.slice(prefix.length);
    extra ??= {};
    // A link may name a key every object has, such as `constructor`.
    extra[bare] = Object.hasOwn(parsed, bare) ? parsed[bare] : "";
  });
  return extra;
}

/** Whether the URL carries the page and the load size: not in infinite mode. */
function pagesInUrl(config: TableViewStateConfig): boolean {
  return config.paginationMode !== "infinite";
}

/** What a URL's table params set, for one namespace. */
function overridesFromParams(
  params: URLSearchParams,
  ns: string,
  config: TableViewStateConfig
): ViewOverrides {
  const out: Overrides = {};
  if (pagesInUrl(config)) {
    const page = readPage(params, 0, ns);
    if (page > 0) out.page = page;
    const limit = readLimit(params, 0, ns);
    if (limit > 0) out.limit = limit;
  }
  const search = params.get(ns + PARAM_SEARCH);
  if (search !== null) out.search = search;
  const sortBy = params.get(ns + PARAM_SORT_BY);
  if (sortBy !== null) out.sortBy = sortBy;
  const sortDir = readSortDir(params, ns);
  if (sortDir) out.sortDir = sortDir;
  const sortLevels = readSortLevels(params, ns);
  if (sortLevels.length > 0) out.sortLevels = sortLevels;
  const groupBy = params.get(ns + PARAM_GROUP_BY);
  if (groupBy !== null) out.groupBy = splitListParam(groupBy);
  const aggregates = parseGroupAggregateOverrides(
    params.get(ns + PARAM_GROUP_AGGREGATES)
  );
  if (Object.keys(aggregates).length > 0) {
    out.groupAggregateOverrides = aggregates;
  }
  const extra = extraFromParams(params, ns, config);
  if (extra) out.extra = extra;
  const filterTree = readFilterTreeParam(params, ns);
  if (filterTree) out.filterTree = filterTree;
  return out;
}

/** Set a param, or delete it when the value is unset. */
function setParam(
  params: URLSearchParams,
  name: string,
  value: string | number | undefined
): void {
  if (value === undefined) params.delete(name);
  else params.set(name, String(value));
}

/** Write the filter params: values, then empty markers for cleared defaults. */
function writeExtraParams(
  params: URLSearchParams,
  extra: ExtraFilters,
  ns: string
): void {
  writeExtra(params, extra, ns);
  for (const [key, value] of Object.entries(extra)) {
    if (isEmptyFilterValue(value)) params.set(ns + FILTER_PREFIX + key, "");
  }
}

/** Whether an override needs its params written: set by the action, or moved. */
type OverrideTouched = (key: keyof ViewOverrides, same: boolean) => boolean;

/** Rewrite the sort params an action wrote or changed. */
function writeSortOverrides(
  params: URLSearchParams,
  before: ViewOverrides,
  after: ViewOverrides,
  touched: OverrideTouched,
  ns: string
): void {
  if (
    touched("sortLevels", sameSortLevels(before.sortLevels, after.sortLevels))
  ) {
    writeSortLevels(params, after.sortLevels ?? [], ns);
  }
  if (touched("sortBy", before.sortBy === after.sortBy)) {
    setParam(params, ns + PARAM_SORT_BY, after.sortBy);
  }
  if (touched("sortDir", before.sortDir === after.sortDir)) {
    setParam(params, ns + PARAM_SORT_DIR, after.sortDir);
  }
}

/**
 * Rewrite, in place, the params of every override an action wrote or changed:
 * exactly the params the action set, as the view state has always written
 * them.
 */
function writeOverrides(
  params: URLSearchParams,
  before: ViewOverrides,
  after: ViewOverrides,
  written: ReadonlySet<PropertyKey>,
  ns: string,
  config: TableViewStateConfig
): void {
  const pages = pagesInUrl(config);
  const touched: OverrideTouched = (key, same) => written.has(key) || !same;
  writeSortOverrides(params, before, after, touched, ns);
  if (touched("search", before.search === after.search)) {
    setParam(params, ns + PARAM_SEARCH, after.search);
  }
  if (pages && touched("limit", before.limit === after.limit)) {
    setParam(params, ns + PARAM_LIMIT, after.limit);
  }
  if (touched("groupBy", sameGroupBy(before.groupBy, after.groupBy))) {
    setParam(
      params,
      ns + PARAM_GROUP_BY,
      after.groupBy === undefined ? undefined : joinListParam(after.groupBy)
    );
  }
  if (
    touched(
      "groupAggregateOverrides",
      shallowEqual(
        before.groupAggregateOverrides,
        after.groupAggregateOverrides
      )
    )
  ) {
    const encoded = serializeGroupAggregateOverrides(
      after.groupAggregateOverrides ?? {}
    );
    setParam(
      params,
      ns + PARAM_GROUP_AGGREGATES,
      encoded === "" ? undefined : encoded
    );
  }
  if (touched("extra", shallowEqual(before.extra, after.extra))) {
    writeExtraParams(params, after.extra ?? {}, ns);
  }
  if (touched("filterTree", before.filterTree === after.filterTree)) {
    writeFilterTreeParam(params, after.filterTree, ns);
  }
  if (pages && touched("page", before.page === after.page)) {
    setParam(params, ns + PARAM_PAGE, after.page);
  }
}

/**
 * Create the table's view-state store, kept in step with a URL.
 *
 * The view state lives in a table store; the URL mirrors it. A change made
 * through the store's mutators is written to the URL, and a URL change
 * (navigation, a router, a hand edit) is read back into the store. `defaults`
 * apply only while nothing has set a key. When the reader explicitly clears a
 * defaulted value (clearing the search, removing a filter chip, clear-all),
 * the URL records the clearing as an EMPTY-valued param (`q=`, `sortBy=`,
 * `f_status=`) so the default does not instantly resurrect. Without a default
 * for the key the param is simply deleted, so URLs stay clean in the common
 * case.
 *
 * @param source - The adapter, namespace and hydration search.
 * @param config - The initial configuration; see {@link TableViewStore.configure}.
 * @param options - The table's store to hold the view state in; one of its
 *   own when absent.
 * @returns The store.
 *
 * @public
 */
export function createTableViewStore(
  source: ViewStateSource,
  config: TableViewStateConfig = {},
  options: { readonly store?: TableStore } = {}
): TableViewStore {
  const { adapter } = source;
  const ns = namespaceOf(source.urlKey);
  const viewOf = viewStateReader();
  const urlViewOf = viewStateReader();
  const serverViewOf = viewStateReader();
  const overridesOf = memoLast(
    (search: string, current: TableViewStateConfig) =>
      overridesFromParams(parseTableUrlState(search, ns), ns, current)
  );
  const initialSearch = adapter.getSearch();
  let initialOverrides: ViewOverrides = {};
  /**
   * The configuration reads use. A binding configures while it renders, so
   * a new one is kept here and reaches the slice with the next action.
   */
  let configured: TableViewStateConfig = {};
  let configPending = false;
  // The configuration and the URL's overrides are the store's starting
  // state: creating the store changes nothing anyone reads.
  const seed = (writer: StoreWriter): void => {
    const configure = configureView(config);
    configure.reduce(writer, configure.payload);
    configured = writer.read(VIEW_CONFIG);
    initialOverrides = overridesOf(initialSearch, configured);
    const start = replaceOverrides(initialOverrides);
    start.reduce(writer, start.payload);
  };
  // In a table's store the view state is a scope of it: its starting state
  // is written where nobody reads yet, and its actions publish with the
  // table's other changes.
  const store = options.store
    ? options.store.scope(seed)
    : createTableStore(seed);
  /** The URL the store last matched, and the overrides it holds there. */
  let synced: { search: string; overrides: ViewOverrides } = {
    search: initialSearch,
    overrides: initialOverrides,
  };
  /**
   * What the URL holds while it has no room for the state on screen. That
   * state stands until the URL reads as something else, or takes a change.
   */
  let kept:
    { readonly overrides: ViewOverrides; readonly key: string } | undefined;
  let pulling = false;
  /** New extra keys read the filter params differently: read the URL again. */
  let rereadUrl = false;

  /** Whether the URL still reads as it did when it had no room. */
  const stillKept = (read: ViewOverrides): boolean =>
    kept !== undefined && stableKey(read) === kept.key;

  /** What the store holds after reading `search`; infinite keeps its pages. */
  const heldAfterRead = (search: string): ViewOverrides => {
    const read = overridesOf(search, configured);
    if (stillKept(read)) return store.read(VIEW_OVERRIDES);
    if (pagesInUrl(configured)) return read;
    return keepLoadedPages(store.read(VIEW_OVERRIDES), read);
  };

  const pull = (): void => {
    const search = adapter.getSearch();
    if (!rereadUrl && search === synced.search) return;
    rereadUrl = false;
    const overrides = heldAfterRead(search);
    if (!stillKept(overridesOf(search, configured))) kept = undefined;
    synced = { search, overrides };
    pulling = true;
    try {
      store.dispatch(replaceOverrides(overrides));
    } finally {
      pulling = false;
    }
  };

  // A change made through the store goes to the URL; one the URL made is
  // already there.
  const push = (): void => {
    if (pulling) return;
    const after = store.read(VIEW_OVERRIDES);
    // A change the URL had no room for is still to be written with this one.
    const before = kept?.overrides ?? synced.overrides;
    const written = store.read(VIEW_WRITTEN);
    const { search, accepted } = proposeTableUrlState(
      adapter.getSearch(),
      ns,
      (params) => writeOverrides(params, before, after, written, ns, configured)
    );
    if (accepted) {
      kept = undefined;
    } else {
      const overrides = overridesOf(search, configured);
      kept = { overrides, key: stableKey(overrides) };
      warnNoRoom(ns);
    }
    adapter.setSearch(search);
    synced = { search: adapter.getSearch(), overrides: after };
  };
  store.slice(VIEW_OVERRIDES).subscribe(push);
  store.slice(VIEW_WRITTEN).subscribe(push);

  const holder: ScreenStateHolder = {
    adapter,
    namespace: ns,
    write(params) {
      const inUrl = overridesOf(adapter.getSearch(), configured);
      if (!stillKept(inUrl)) return false;
      const shown = store.read(VIEW_OVERRIDES);
      writeOverrides(params, inUrl, shown, new Set(), ns, configured);
      return true;
    },
    take(params, search) {
      const inUrl = overridesOf(search, configured);
      const whole = overridesFromParams(params, ns, configured);
      const key = stableKey(inUrl);
      if (stableKey(whole) === key) {
        if (!kept) return;
        kept = undefined;
        rereadUrl = true;
        pull();
        return;
      }
      kept = { overrides: inUrl, key };
      synced = { search: adapter.getSearch(), overrides: whole };
      pulling = true;
      try {
        store.dispatch(replaceOverrides(whole));
      } finally {
        pulling = false;
      }
    },
  };

  let adapterListeners = 0;
  let stopAdapter: (() => void) | undefined;
  let letGo: (() => void) | undefined;
  /** Follow the URL while someone reads; returns the release. */
  const follow = (): (() => void) => {
    adapterListeners += 1;
    stopAdapter ??= adapter.subscribe(pull);
    letGo ??= holdScreenState(holder);
    pull();
    let released = false;
    return () => {
      if (released) return;
      released = true;
      adapterListeners -= 1;
      if (adapterListeners > 0) return;
      stopAdapter?.();
      stopAdapter = undefined;
      letGo?.();
      letGo = undefined;
    };
  };

  /** The configuration a binding set since the last action, into the slice. */
  const applyConfig = (): void => {
    if (!configPending) return;
    configPending = false;
    store.dispatch(configureView(configured));
  };

  const act =
    <TArgs extends readonly unknown[]>(run: (...args: TArgs) => void) =>
    (...args: TArgs): void => {
      applyConfig();
      pull();
      run(...args);
    };

  return {
    getSnapshot() {
      const search = adapter.getSearch();
      // The URL moved ahead of the store and nobody has read it back yet:
      // answer from the URL without writing the store.
      if (rereadUrl || search !== synced.search) {
        return urlViewOf(heldAfterRead(search), configured);
      }
      return viewOf(store.read(VIEW_OVERRIDES), configured);
    },
    getServerSnapshot: () => {
      return serverViewOf(
        overridesOf(source.serverSearch?.() ?? "", configured),
        configured
      );
    },
    subscribe(listener) {
      const release = follow();
      const stop = store.slice(VIEW_OVERRIDES).subscribe(listener);
      return () => {
        stop();
        release();
      };
    },
    // A binding configures while it renders, so this writes no store: reads
    // derive the view with the new defaults at once, and the next action
    // carries them into the slice its reducers read.
    configure(next) {
      const previous = configured;
      if (sameViewConfig(previous, next)) return;
      configured = next;
      configPending = true;
      if (
        sameItems(previous.numberExtraKeys ?? [], next.numberExtraKeys ?? []) &&
        sameItems(previous.arrayExtraKeys ?? [], next.arrayExtraKeys ?? []) &&
        pagesInUrl(previous) === pagesInUrl(next)
      ) {
        return;
      }
      // The keys and the pagination mode decide how params read: reads answer
      // from the URL until the next change reads it back into the store.
      rereadUrl = true;
    },
    claimNamespace() {
      const counts =
        namespaceRegistry.get(adapter) ?? new Map<string, number>();
      namespaceRegistry.set(adapter, counts);
      const claimed = (counts.get(ns) ?? 0) + 1;
      counts.set(ns, claimed);
      if (claimed > 1) {
        devWarn(
          `two tables share the URL namespace "${ns || "(bare)"}" — give each table a distinct \`urlKey\` or their state will clobber each other.`
        );
      }
      const release = follow();
      return () => {
        release();
        // The claim above guarantees an entry; drop it at zero so the
        // registry never grows.
        const remaining = counts.get(ns)! - 1;
        if (remaining === 0) counts.delete(ns);
        else counts.set(ns, remaining);
      };
    },
    ...viewStoreActions(store, act),
  };
}

/* ── Opt-in slices ─────────────────────────────────────────────────── */

/**
 * How one slice of view state lives in the URL.
 *
 * @typeParam T - The slice's value.
 * @typeParam TConfig - What the slice is configured with.
 *
 * @public
 */
export interface UrlSliceSpec<T, TConfig extends object> {
  /** Read the value, defaults applied, from a namespaced params snapshot. */
  read(params: URLSearchParams, ns: string, config: TConfig): T;
  /** Write a value into a namespaced params snapshot. */
  write(params: URLSearchParams, value: T, ns: string, config: TConfig): void;
  /**
   * Trailing debounce for the URL write, in milliseconds. The value reads
   * back at once either way; `0` or omitted writes immediately.
   */
  readonly writeDebounceMs?: number;
}

/**
 * One slice of view state and its setter.
 *
 * @public
 */
export interface UrlSliceStore<
  T,
  TConfig extends object,
> extends ViewStateSubscription<T> {
  /** Replace the configuration. A value-for-value equal one changes nothing. */
  readonly configure: (config: TConfig) => void;
  /**
   * Set the value. A debounced slice reads it back at once and writes the URL
   * when the reader pauses; an immediate slice writes at once.
   */
  readonly set: (value: T) => void;
  /**
   * Write a value still waiting on its debounce now, for a table that goes
   * away. One set on a page the reader has left since is dropped: the address
   * is another page's.
   */
  readonly flush: () => void;
}

const NOTHING_PENDING: unique symbol =
  /* @__PURE__ */ Symbol("nothing pending");

/**
 * Create the store for one slice of view state.
 *
 * @param source - The adapter, namespace and hydration search.
 * @param spec - How the slice reads and writes the URL.
 * @param config - The slice's initial configuration.
 * @returns The store.
 *
 * @public
 */
export function createUrlSliceStore<T, TConfig extends object>(
  source: ViewStateSource,
  spec: UrlSliceSpec<T, TConfig>,
  config: TConfig
): UrlSliceStore<T, TConfig> {
  const { adapter } = source;
  const ns = namespaceOf(source.urlKey);
  let current = config;
  let version = 0;
  // Optimistic overlay: the value that has not reached the URL yet.
  let pending: T | typeof NOTHING_PENDING = NOTHING_PENDING;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();
  const notify = (): void => {
    for (const listener of listeners) listener();
  };

  const deriver = () =>
    memoLast((search: string, _version: number): T =>
      spec.read(parseTableUrlState(search, ns), ns, current)
    );
  const client = deriver();
  const server = deriver();

  // A value the URL had no room for, and what the URL reads as without it.
  // It stands until the next change, or until the URL carries another value.
  let unwritten: { readonly value: T; readonly over: T } | undefined;

  const read = (): T => {
    const inUrl = client(adapter.getSearch(), version);
    if (!unwritten) return inUrl;
    const { value, over } = unwritten;
    return inUrl === over || stableKey(inUrl) === stableKey(over)
      ? value
      : inUrl;
  };

  const persist = (value: T): void => {
    unwritten = undefined;
    const { search, accepted } = proposeTableUrlState(
      adapter.getSearch(),
      ns,
      (params) => spec.write(params, value, ns, current)
    );
    if (!accepted) {
      unwritten = { value, over: client(search, version) };
      warnNoRoom(ns);
    }
    adapter.setSearch(search);
    if (!accepted) notify();
  };

  const holder: ScreenStateHolder = {
    adapter,
    namespace: ns,
    write(params) {
      const inUrl = client(adapter.getSearch(), version);
      const shown = pending === NOTHING_PENDING ? read() : pending;
      if (shown === inUrl) return false;
      spec.write(params, shown, ns, current);
      return true;
    },
    take(params, search) {
      // A change still waiting belongs to the state this one replaces.
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
      pending = NOTHING_PENDING;
      const over = client(search, version);
      const value = spec.read(params, ns, current);
      unwritten =
        stableKey(value) === stableKey(over) ? undefined : { value, over };
      notify();
    },
  };
  let letGo: (() => void) | undefined;

  /** The page the waiting value was set on. */
  let pendingPage: string | undefined;

  const settle = (page: string | undefined): void => {
    if (timer === undefined) return;
    const value = pending as T;
    clearTimeout(timer);
    timer = undefined;
    // Release the old operation before calling the adapter. Its listeners
    // may accept a newer value or call flush again during this write.
    pending = NOTHING_PENDING;
    if (page === pendingPage) persist(value);
  };

  return {
    getSnapshot: () => (pending === NOTHING_PENDING ? read() : pending),
    getServerSnapshot: () =>
      pending === NOTHING_PENDING
        ? server(source.serverSearch?.() ?? "", version)
        : pending,
    subscribe(listener) {
      listeners.add(listener);
      letGo ??= holdScreenState(holder);
      const release = adapter.subscribe(listener);
      return () => {
        listeners.delete(listener);
        release();
        if (listeners.size > 0) return;
        letGo?.();
        letGo = undefined;
      };
    },
    configure(next) {
      const same = shallowEqual(current, next);
      current = next;
      if (!same) version++;
    },
    set(value) {
      const delay = spec.writeDebounceMs ?? 0;
      if (delay <= 0) {
        persist(value);
        return;
      }
      pending = value;
      pendingPage = adapterPage(adapter);
      if (timer !== undefined) clearTimeout(timer);
      // Own the timer before notifying: a subscriber may accept a newer
      // value, flush this one, or dispose its binding synchronously.
      timer = setTimeout(() => {
        // The table is still there, so the page it is on now is its own.
        settle(pendingPage);
        notify();
      }, delay);
      notify();
    },
    flush: () => {
      settle(adapterPage(adapter));
    },
  };
}
