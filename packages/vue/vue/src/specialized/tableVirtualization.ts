/**
 * A headless row window over the virtualizers the table body uses, for a host
 * that draws its own rows. Its own module, so a table that never calls it
 * keeps the window code out of its first load.
 */
import type { TableVirtualization } from "@adapttable/core";
import {
  DEFAULT_ROW_SIZE_PX,
  VIRTUAL_OVERSCAN,
} from "@adapttable/core/binding";
import {
  EndReachedLatch,
  materializeWindowRows,
  RowPairMeasureController,
  rowWindow,
  virtualItemMeta,
} from "@adapttable/core/window";
import type { VirtualItem } from "@tanstack/virtual-core";
import {
  computed,
  type ComputedRef,
  type MaybeRefOrGetter,
  onScopeDispose,
  shallowRef,
  toValue,
  triggerRef,
  watch,
} from "vue";

import { useScopeActivity } from "../store";
import { useVirtualizerPair } from "./virtualizerPair";

/**
 * Inputs for {@link useTableVirtualization}.
 *
 * @public
 */
export interface UseTableVirtualizationOptions<TRow> {
  /** The rows to window, in render order. */
  readonly rows: MaybeRefOrGetter<readonly TRow[]>;
  /** The host's row identity; the window measures rows by it. */
  readonly rowKey: (row: TRow) => string;
  /** Whether to window at all; false renders every row. Defaults to false. */
  readonly enabled?: MaybeRefOrGetter<boolean>;
  /** Estimated pixel height of one row, or of the row at an index. */
  readonly estimateSize?: MaybeRefOrGetter<
    number | ((index: number) => number)
  >;
  /** Extra rows beyond the viewport. */
  readonly overscan?: MaybeRefOrGetter<number>;
  /** Where the list starts in the page, for a page-scrolled list. */
  readonly scrollMargin?: MaybeRefOrGetter<number>;
  /**
   * The scroll box, when the rows scroll inside one rather than the page.
   * Omit to follow the page.
   */
  readonly getScrollElement?: () => HTMLElement | null;
  /** Called once when the window reaches the last row. */
  readonly onEndReached?: () => void;
  /**
   * Whether rows can open a detail panel. The window then measures each row
   * with its panel; without panels the extra observers are pure cost.
   */
  readonly expandable?: MaybeRefOrGetter<boolean>;
}

/**
 * A headless row window over the virtualizers the table body uses, for a
 * host that draws its own rows: the visible rows with their padding, and the
 * refs that measure them. Call it in a component or an effect scope;
 * stopping the scope releases it.
 *
 * @param options - See {@link UseTableVirtualizationOptions}.
 * @returns The window, as a computed ref.
 *
 * @public
 */
export function useTableVirtualization<TRow>(
  options: UseTableVirtualizationOptions<TRow>
): ComputedRef<TableVirtualization<TRow>> {
  let disposed = false;
  const items = shallowRef<readonly VirtualItem[]>([]);
  const rows = computed(() => toValue(options.rows));
  const enabled = computed(() => toValue(options.enabled) ?? false);
  const expandable = computed(() => toValue(options.expandable) ?? false);
  const estimate = computed(
    () => toValue(options.estimateSize) ?? DEFAULT_ROW_SIZE_PX
  );
  // A component put away by KeepAlive neither follows the page's scroll nor
  // asks for more rows.
  const active = useScopeActivity();
  const pairs = new RowPairMeasureController((index, size) =>
    pair.current().resizeItem(index, size)
  );
  const pair = useVirtualizerPair({
    settings: () => {
      const list = rows.value;
      const size = estimate.value;
      return {
        count: list.length,
        estimateSize: typeof size === "number" ? () => size : size,
        getItemKey: (index: number) => {
          const row = list[index];
          return row === undefined ? String(index) : options.rowKey(row);
        },
        overscan: toValue(options.overscan) ?? VIRTUAL_OVERSCAN,
      };
    },
    enabled: () => enabled.value && active.value,
    elementMode: () => options.getScrollElement !== undefined,
    scrollElement: () => options.getScrollElement?.() ?? null,
    scrollMargin: () => toValue(options.scrollMargin) ?? 0,
    active,
    isDisposed: () => disposed,
    onChange: () => {
      items.value = pair.current().getVirtualItems();
      triggerRef(items);
    },
    afterUpdate: () => {
      items.value = pair.current().getVirtualItems();
    },
    connect: () => pairs.connect(),
  });
  const endLatch = new EndReachedLatch();
  watch([items, enabled], () => {
    if (
      endLatch.check(
        enabled.value && items.value.length > 0,
        rows.value.length,
        items.value.at(-1)?.index
      )
    )
      options.onEndReached?.();
  });
  onScopeDispose(() => {
    disposed = true;
    pair.dispose();
  });
  const measureElement = (node: Element | null): void => {
    if (!disposed) pair.current().measureElement(node);
  };
  const measureRowPair = {
    row: (index: number) => (node: Element | null) =>
      pairs.attach(index, "row", node),
    detail: (index: number) => (node: Element | null) =>
      pairs.attach(index, "detail", node),
  };
  return computed(() => {
    const on = enabled.value;
    const meta = items.value.map(virtualItemMeta);
    const live = on && meta.length > 0;
    const list = rows.value;
    const virtualizer = pair.current();
    return rowWindow({
      enabled: on,
      rows: materializeWindowRows(list, options.rowKey, on, live ? meta : []),
      count: list.length,
      virtualizer: {
        getTotalSize: () => virtualizer.getTotalSize(),
        measureElement,
        options: { scrollMargin: toValue(options.scrollMargin) ?? 0 },
      },
      items: live ? meta : [],
      estimateSize: estimate.value,
      expandable: expandable.value,
      measureRowPair: expandable.value ? measureRowPair : undefined,
    });
  });
}
