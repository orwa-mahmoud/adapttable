import { useSyncExternalStore } from "react";

const neverChanges = () => () => undefined;
const live = () => false;
const served = () => true;

/**
 * Whether this draw is of the page a server sends: on the server, and while
 * React takes that page over, when both must draw the same.
 *
 * @returns `false` from then on, and in a tree the browser starts.
 */
export function useServing(): boolean {
  return useSyncExternalStore(neverChanges, live, served);
}
