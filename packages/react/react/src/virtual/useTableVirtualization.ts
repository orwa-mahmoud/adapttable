/**
 * TanStack-backed row virtualization hooks.
 *
 * Import from `@adapttable/core` / `@adapttable/core/binding` only when a
 * table composes {@link virtualize}. The base table graph must not reach this
 * file — types and pure helpers live in {@link ./virtualTableModel}.
 */

import {
  type KeyedVirtualization,
  type TableVirtualization,
  type VirtualTableRow,
} from "@adapttable/core";
import {
  asSizeEstimator,
  DEFAULT_ROW_SIZE_PX,
  EndReachedLatch,
  keyedWindow,
  materializeWindowRows,
  rowWindow,
  shownItemSize,
  trimItemSizes,
  VIRTUAL_OVERSCAN,
  virtualItemMeta,
} from "@adapttable/core/binding";
import {
  measureElement,
  useVirtualizer,
  useWindowVirtualizer,
} from "@tanstack/react-virtual";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useLatest } from "../hooks/useLatest";
import { useRowPairMeasurer } from "./measureRowPair";
import { useServedItems } from "./useServedItems";

/** The attribute a measured element states its index in, by default. */
const DEFAULT_INDEX_ATTRIBUTE = "data-index";

/** Measures an item, unless its list is not shown; see core's `shownItemSize`. */
const measureDrawn: typeof measureElement = (element, entry, instance) =>
  shownItemSize(measureElement(element, entry, instance), element, instance);

export type {
  KeyedVirtualization,
  TableVirtualization,
  VirtualItemMeta,
  VirtualTableRow,
} from "@adapttable/core";
export { windowGroupedEntries } from "@adapttable/core";
export {
  resolveVirtualRows,
  rowSourceIndex,
  virtualColumnSpan,
} from "@adapttable/core/binding";

/**
 * Options for `useTableVirtualization`.
 *
 * @public
 */
export interface UseTableVirtualizationOptions<TRow> {
  /** Source rows from the table source. */
  rows: readonly TRow[];
  /** Stable row key resolver. */
  rowKey: (row: TRow) => string;
  /** Master switch; adapters keep this optional. */
  enabled?: boolean;
  /** Estimated row/card size in px, or a per-index reader. */
  estimateSize?: number | ((index: number) => number);
  /** Extra items rendered before/after the visible window. */
  overscan?: number;
  /** Window virtualizer scroll margin, usually sticky header height. */
  scrollMargin?: number;
  /**
   * The space the list's own CSS puts between two items, in pixels. The
   * window counts it in the list's height and leaves it out of the spacers.
   */
  gap?: number;
  /**
   * Scroll container accessor. When provided, the virtual window tracks
   * THIS element's scrolling (a `maxHeight` box) instead of the page —
   * that's how `virtualize` + `maxHeight` compose.
   */
  getScrollElement?: () => Element | null;
  /** Called when the virtual window reaches the last source row. */
  onEndReached?: () => void;
  /**
   * Whether rows can expand. With detail panels in play the window measures
   * each row together with its panel; without them the extra observers would
   * be pure cost.
   */
  expandable?: boolean;
}

/**
 * Headless window virtualization for adapter tables. When disabled, it returns
 * every row and no spacer/measurement data, so adapters can use the same render
 * path for virtual and non-virtual tables.
 *
 * @public
 */
export function useTableVirtualization<TRow>(
  input: UseTableVirtualizationOptions<TRow>
): TableVirtualization<TRow> {
  return useTableVirtualizer(input).virtualization;
}

/**
 * {@link useTableVirtualization}, plus the virtualizer's own scroll — what the
 * table's body needs to bring an unrendered row into the window.
 *
 * The React Compiler leaves this hook and {@link useKeyedVirtualizer} as they
 * are: TanStack Virtual's virtualizer changes in place, so what it returns
 * cannot be kept.
 */
export function useTableVirtualizer<TRow>({
  rows,
  rowKey,
  enabled = false,
  estimateSize = DEFAULT_ROW_SIZE_PX,
  overscan = VIRTUAL_OVERSCAN,
  scrollMargin = 0,
  gap = 0,
  getScrollElement,
  onEndReached,
  expandable = false,
}: UseTableVirtualizationOptions<TRow>): {
  virtualization: TableVirtualization<TRow>;
  scrollToIndex: (index: number) => void;
} {
  const elementMode = getScrollElement !== undefined;
  // Stable identity, re-keyed ONLY when the data changes: the virtualizer
  // memoises its measurements on `getItemKey`, so an inline closure (or the
  // routinely-inline `rowKey` prop) invalidated the cache every render — a
  // full O(n) rebuild with n rowKey calls per keystroke at 10k rows. The
  // extractor reads through a ref (ids for the same row are stable by
  // contract), so only a new `rows` array re-keys.
  const rowKeyRef = useRef(rowKey);
  rowKeyRef.current = rowKey;
  const getItemKey = useCallback(
    (index: number): string => {
      const row = rows[index];
      return row === undefined ? String(index) : rowKeyRef.current(row);
    },
    [rows]
  );
  // Both hooks must run unconditionally (rules of hooks); exactly one is
  // enabled. Window mode tracks the page; element mode tracks the box.
  // Row refs measure during React commits; let React batch those updates.
  const windowVirtualizer = useWindowVirtualizer({
    useFlushSync: false,
    measureElement: measureDrawn,
    count: rows.length,
    enabled: enabled && !elementMode,
    estimateSize: asSizeEstimator(estimateSize),
    getItemKey,
    overscan,
    scrollMargin,
    gap,
  });
  const elementVirtualizer = useVirtualizer({
    useFlushSync: false,
    measureElement: measureDrawn,
    count: rows.length,
    enabled: enabled && elementMode,
    getScrollElement: getScrollElement ?? (() => null),
    initialOffset: () => getScrollElement?.()?.scrollTop ?? 0,
    estimateSize: asSizeEstimator(estimateSize),
    getItemKey,
    overscan,
    gap,
  });
  const virtualizer = elementMode ? elementVirtualizer : windowVirtualizer;
  useEffect(() => {
    trimItemSizes<number | string | bigint>(
      virtualizer.itemSizeCache,
      rows.length,
      getItemKey
    );
  }, [virtualizer, rows, getItemKey]);

  const virtualItems = virtualizer.getVirtualItems();
  const active = enabled && virtualItems.length > 0;
  const measureRowPair = useRowPairMeasurer(virtualizer, enabled && expandable);
  const served = useServedItems({
    enabled,
    count: rows.length,
    sizeOf: asSizeEstimator(estimateSize),
    overscan,
    gap,
    scrollMargin,
    getItemKey,
  });
  const items = useMemo(
    () => (active ? virtualItems.map(virtualItemMeta) : served),
    [active, served, virtualItems]
  );
  const materializedRows = useMemo<readonly VirtualTableRow<TRow>[]>(
    () => materializeWindowRows(rows, rowKey, enabled, items),
    [enabled, items, rowKey, rows]
  );

  // `virtualItems` is a fresh array every render, so a naive effect would call
  // `onEndReached` on every render while the last row stays in view. Notify at
  // most once per row count: re-arm only when more rows actually load (the
  // count grows) or the user scrolls back off the end.
  const [endLatch] = useState(() => new EndReachedLatch());
  useEffect(() => {
    if (endLatch.check(active, rows.length, virtualItems.at(-1)?.index)) {
      onEndReached?.();
    }
  }, [active, endLatch, onEndReached, rows.length, virtualItems]);

  const scrollToIndex = useCallback(
    (index: number) => {
      virtualizer.scrollToIndex(index, {
        align: "center",
        behavior: "instant",
      });
    },
    [virtualizer]
  );

  return {
    virtualization: rowWindow({
      enabled,
      rows: materializedRows,
      count: rows.length,
      virtualizer,
      items,
      estimateSize,
      expandable,
      measureRowPair,
    }),
    scrollToIndex,
  };
}

/**
 * Virtualize an opaque keyed list (e.g. grouped flat entries). Same window /
 * element modes as `useTableVirtualization`.
 *
 * @public
 */
export function useKeyedVirtualization(options: {
  keys: readonly string[];
  enabled?: boolean;
  estimateSize?: number | ((index: number) => number);
  overscan?: number;
  scrollMargin?: number;
  getScrollElement?: () => Element | null;
  onEndReached?: () => void;
  /**
   * The space the list's own CSS puts between two entries, in pixels. The
   * window counts it in the list's height and leaves it out of the spacers.
   */
  gap?: number;
  /**
   * The attribute a measured element states its index in; `data-index` when
   * omitted. A list of card lines uses its own, and keeps `data-index` for
   * the row.
   */
  indexAttribute?: string;
  /**
   * How many items the list holds, when a key stands for several of them: a
   * line of cards. The end of the list is then counted in items, so a page
   * that only fills the last line still arms the next load.
   */
  itemCount?: number;
  /** The last item under the key at an index, when `itemCount` is given. */
  lastItemOf?: (index: number) => number;
}): KeyedVirtualization {
  return useKeyedVirtualizer(options).virtualization;
}

/**
 * {@link useKeyedVirtualization}, plus the virtualizer's own scroll.
 */
export function useKeyedVirtualizer(
  options: Parameters<typeof useKeyedVirtualization>[0]
): {
  virtualization: KeyedVirtualization;
  scrollToIndex: (index: number) => void;
} {
  const {
    keys,
    enabled = false,
    estimateSize = DEFAULT_ROW_SIZE_PX,
    overscan = VIRTUAL_OVERSCAN,
    scrollMargin = 0,
    getScrollElement,
    onEndReached,
    gap = 0,
    indexAttribute = DEFAULT_INDEX_ATTRIBUTE,
    itemCount,
    lastItemOf,
  } = options;
  const elementMode = getScrollElement !== undefined;
  const getItemKey = useCallback(
    (index: number): string => keys[index] ?? String(index),
    [keys]
  );
  const sizeOf = asSizeEstimator(estimateSize);
  const served = useServedItems({
    enabled,
    count: keys.length,
    sizeOf,
    overscan,
    gap,
    scrollMargin,
    getItemKey,
  });
  // Row refs measure during React commits; let React batch those updates.
  const windowVirtualizer = useWindowVirtualizer({
    useFlushSync: false,
    measureElement: measureDrawn,
    count: keys.length,
    enabled: enabled && !elementMode,
    estimateSize: sizeOf,
    getItemKey,
    overscan,
    scrollMargin,
    gap,
    indexAttribute,
  });
  const elementVirtualizer = useVirtualizer({
    useFlushSync: false,
    measureElement: measureDrawn,
    count: keys.length,
    enabled: enabled && elementMode,
    getScrollElement: getScrollElement ?? (() => null),
    initialOffset: () => getScrollElement?.()?.scrollTop ?? 0,
    estimateSize: sizeOf,
    getItemKey,
    overscan,
    gap,
    indexAttribute,
  });
  const virtualizer = elementMode ? elementVirtualizer : windowVirtualizer;
  useEffect(() => {
    trimItemSizes<number | string | bigint>(
      virtualizer.itemSizeCache,
      keys.length,
      getItemKey
    );
  }, [virtualizer, keys, getItemKey]);
  const virtualItems = virtualizer.getVirtualItems();
  const active = enabled && virtualItems.length > 0;

  // The end of the list is counted in items: where a key stands for a line of
  // cards, a page that only fills the last line leaves the key count as it
  // was, and a count of keys would never ask for the next page.
  const lastItemOfRef = useLatest(lastItemOf);
  const endCount = itemCount ?? keys.length;
  const [endLatch] = useState(() => new EndReachedLatch());
  useEffect(() => {
    const lastKey = virtualItems.at(-1)?.index;
    const last =
      lastKey === undefined || itemCount === undefined
        ? lastKey
        : (lastItemOfRef.current?.(lastKey) ?? lastKey);
    if (endLatch.check(active, endCount, last)) {
      onEndReached?.();
    }
  }, [
    active,
    endLatch,
    onEndReached,
    endCount,
    itemCount,
    virtualItems,
    lastItemOfRef,
  ]);

  const scrollToIndex = useCallback(
    (index: number) => {
      virtualizer.scrollToIndex(index, {
        align: "center",
        behavior: "instant",
      });
    },
    [virtualizer]
  );

  return {
    virtualization: keyedWindow({
      enabled,
      count: keys.length,
      virtualizer,
      items: active ? virtualItems.map(virtualItemMeta) : served,
      estimateSize,
    }),
    scrollToIndex,
  };
}
