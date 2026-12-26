/**
 * The state one table shows, for whoever keeps or restores it as a whole.
 *
 * The URL holds most of it. A state too long for the URL, and a change still
 * waiting to be written, are in the table's stores alone. Those on screen are
 * asked, so a saved view holds what the reader sees and gives all of it back.
 */
import { stableKey } from "../utils/stableKey";
import { holdersOf, type ScreenStateHolder } from "./screenHolders";
import type { UrlStateAdapter } from "./urlStateAdapter";
import {
  applyTableUrlState,
  captureTableUrlState,
  fitTableUrlState,
  parseSavedTableState,
  parseTableUrlState,
  stampTableUrlState,
} from "./urlStateCodec";
import { overridesFromParams, writeOverrides } from "./viewStateStore";

/** Write what a store shows and the URL does not hold; whether there was any. */
function writeHeld(
  holder: ScreenStateHolder,
  params: URLSearchParams
): boolean {
  if ("write" in holder) return holder.write(params);
  const { namespace } = holder;
  const config = holder.config();
  const kept = holder.kept();
  const inUrl = overridesFromParams(params, namespace, config);
  // The URL may have moved on since, and then says it all.
  if (!kept || stableKey(inUrl) !== stableKey(kept)) return false;
  writeOverrides(params, inUrl, holder.shown(), new Set(), namespace, config);
  return true;
}

/** Let a store show the state `params` describe, whose URL is now `search`. */
function takeHeld(
  holder: ScreenStateHolder,
  params: URLSearchParams,
  search: string
): void {
  if ("take" in holder) {
    holder.take(params, search);
    return;
  }
  const { namespace } = holder;
  const config = holder.config();
  const whole = overridesFromParams(params, namespace, config);
  const inUrl = overridesFromParams(
    parseTableUrlState(search, namespace),
    namespace,
    config
  );
  if (stableKey(whole) !== stableKey(inUrl)) holder.keep(whole, inUrl);
  // The store follows the URL by itself, but for a state it kept over it.
  else if (holder.kept()) holder.keep(whole, undefined);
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
    beyondUrl = writeHeld(holder, params) || beyondUrl;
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
    takeHeld(holder, params, search);
  }
}
