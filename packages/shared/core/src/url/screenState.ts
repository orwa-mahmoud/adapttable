/**
 * The state one table shows, for whoever keeps or restores it as a whole.
 *
 * The URL holds most of it. A state too long for the URL, and a change still
 * waiting to be written, are in the table's stores alone. Each store that is
 * read says so here, so a saved view holds what the reader sees and gives all
 * of it back.
 */
import type { UrlStateAdapter } from "./urlStateAdapter";
import {
  applyTableUrlState,
  captureTableUrlState,
  fitTableUrlState,
  parseSavedTableState,
  parseTableUrlState,
  stampTableUrlState,
} from "./urlStateCodec";

/** A store of one table's state, while somebody reads it. */
export interface ScreenStateHolder {
  readonly adapter: UrlStateAdapter;
  readonly namespace: string;
  /**
   * Write what the store shows and the URL does not hold.
   *
   * @returns Whether there was any.
   */
  readonly write: (params: URLSearchParams) => boolean;
  /**
   * Show the state `params` describe.
   *
   * @param params - The whole state of the table.
   * @param search - The query string that now holds as much of it as fits.
   */
  readonly take: (params: URLSearchParams, search: string) => void;
}

const holders = /* @__PURE__ */ new Set<ScreenStateHolder>();

/** What each forwarding adapter reads and writes through. */
const forwardsTo = /* @__PURE__ */ new WeakMap<
  UrlStateAdapter,
  UrlStateAdapter
>();

/**
 * Say that `adapter` forwards to `given`, so what is kept beside one of them
 * is found through the other.
 *
 * @param adapter - The adapter that forwards.
 * @param given - The one it reads and writes through now.
 *
 * @public
 */
export function forwardUrlAdapter(
  adapter: UrlStateAdapter,
  given: UrlStateAdapter
): void {
  forwardsTo.set(adapter, given);
}

/**
 * The adapter that `adapter` forwards to, or `adapter` itself.
 *
 * @param adapter - The adapter a table was given.
 * @returns The one whose state it shares.
 *
 * @public
 */
export function givenUrlAdapter(adapter: UrlStateAdapter): UrlStateAdapter {
  return forwardsTo.get(adapter) ?? adapter;
}

/**
 * Let a store be found while it follows its adapter.
 *
 * @param holder - The store.
 * @param onChange - Hears the adapter.
 * @returns Stops both.
 */
export function holdScreenState(
  holder: ScreenStateHolder,
  onChange: () => void
): () => void {
  const stop = holder.adapter.subscribe(onChange);
  holders.add(holder);
  return () => {
    holders.delete(holder);
    stop();
  };
}

function holdersOf(
  adapter: UrlStateAdapter,
  namespace: string
): ScreenStateHolder[] {
  const given = givenUrlAdapter(adapter);
  return [...holders].filter(
    (holder) =>
      holder.namespace === namespace &&
      givenUrlAdapter(holder.adapter) === given
  );
}

/** One table's state as its reader sees it, as a query string of any length. */
export function captureScreenState(
  adapter: UrlStateAdapter,
  namespace: string
): string {
  const search = adapter.getSearch();
  const params = parseTableUrlState(search, namespace);
  let beyondUrl = false;
  for (const holder of holdersOf(adapter, namespace)) {
    beyondUrl = holder.write(params) || beyondUrl;
  }
  if (!beyondUrl) return captureTableUrlState(search, namespace);
  return stampTableUrlState(params, namespace).toString();
}

/**
 * Show a captured state. The URL takes it whole where it has room, and else
 * all but its longest parts, which the table's stores then hold.
 */
export function showScreenState(
  adapter: UrlStateAdapter,
  saved: string,
  namespace: string
): void {
  const fitting = fitTableUrlState(saved, namespace);
  const search = applyTableUrlState(adapter.getSearch(), fitting, namespace);
  adapter.setSearch(search);
  const params = parseSavedTableState(saved, namespace);
  for (const holder of holdersOf(adapter, namespace)) {
    holder.take(params, search);
  }
}
