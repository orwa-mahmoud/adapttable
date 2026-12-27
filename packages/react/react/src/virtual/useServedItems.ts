import type { VirtualItemMeta } from "@adapttable/core";
import { firstWindow } from "@adapttable/core/binding";
import { useMemo, useSyncExternalStore } from "react";

const NO_ITEMS: readonly VirtualItemMeta[] = [];
const neverChanges = () => () => undefined;
const live = () => false;
const served = () => true;

/**
 * The items a windowed list draws before there is a viewport to measure: in
 * the page a server sends, and while React takes that page over, when both
 * must draw the same. Empty from then on, and in a list the browser starts.
 *
 * @param list - Whether the list windows, how many items it holds, the
 *   estimated size of each, the overscan, the space between two items and the
 *   scroll margin above the first.
 * @returns The first screenful, or no items once the window is live.
 */
export function useServedItems(list: {
  readonly enabled: boolean;
  readonly count: number;
  readonly sizeOf: (index: number) => number;
  readonly overscan: number;
  readonly gap: number;
  readonly scrollMargin: number;
  readonly getItemKey: (index: number) => string;
}): readonly VirtualItemMeta[] {
  const { enabled, count, sizeOf, overscan, gap, scrollMargin, getItemKey } =
    list;
  const serving = useSyncExternalStore(neverChanges, live, served);
  return useMemo(() => {
    if (!serving || !enabled) return NO_ITEMS;
    let start = scrollMargin;
    return firstWindow({ count, estimate: sizeOf, overscan }).indices.map(
      (index) => {
        const size = sizeOf(index);
        const item = {
          index,
          start,
          end: start + size,
          size,
          key: getItemKey(index),
          lane: 0,
        };
        start = item.end + gap;
        return item;
      }
    );
  }, [
    serving,
    enabled,
    count,
    sizeOf,
    overscan,
    gap,
    scrollMargin,
    getItemKey,
  ]);
}
