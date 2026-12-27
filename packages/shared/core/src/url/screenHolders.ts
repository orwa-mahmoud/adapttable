/**
 * The stores of the tables on screen, for whoever keeps or restores what a
 * table shows as a whole. A store only says it is there: what a saved view
 * does with it comes with saved views.
 */
import type { TableViewStateConfig, ViewOverrides } from "../state/viewState";
import type { UrlStateAdapter } from "./urlStateAdapter";

interface HeldStore {
  readonly adapter: UrlStateAdapter;
  readonly namespace: string;
}

/** One slice of a table's state, while somebody reads it. */
export interface SliceHolder extends HeldStore {
  /**
   * Write what the slice shows and the URL does not hold.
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

/** A table's view state, while somebody reads it. */
export interface TableHolder extends HeldStore {
  /** What the store reads its params with. */
  readonly config: () => TableViewStateConfig;
  /** What the URL holds while it has no room for the state on screen. */
  readonly kept: () => ViewOverrides | undefined;
  /** The state on screen. */
  readonly shown: () => ViewOverrides;
  /**
   * Show a state.
   *
   * @param whole - The state.
   * @param inUrl - What the URL holds of it, when that is not all.
   */
  readonly keep: (
    whole: ViewOverrides,
    inUrl: ViewOverrides | undefined
  ) => void;
}

/** A store of one table's state, while somebody reads it. */
export type ScreenStateHolder = SliceHolder | TableHolder;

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

/** The stores one table has on screen. */
export function holdersOf(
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
