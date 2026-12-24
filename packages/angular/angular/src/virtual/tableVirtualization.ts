/**
 * Row (and keyed-list) virtualization for Angular — `@tanstack/angular-virtual`
 * over core's virtual table model.
 *
 * Import from this module only when a table wants the window. The base table
 * graph never reaches TanStack.
 */
import {
  type KeyedVirtualization,
  type TableVirtualization,
} from "@adapttable/core";
import {
  DEFAULT_ROW_SIZE_PX,
  VIRTUAL_OVERSCAN,
} from "@adapttable/core/binding";
import {
  asSizeEstimator,
  EndReachedLatch,
  keyedWindow,
  materializeWindowRows,
  rowWindow,
  shownItemSize,
  trimItemSizes,
  virtualItemMeta,
} from "@adapttable/core/window";
import {
  afterNextRender,
  assertInInjectionContext,
  computed,
  DestroyRef,
  effect,
  EnvironmentInjector,
  inject,
  Injector,
  isSignal,
  runInInjectionContext,
  type Signal,
} from "@angular/core";
import {
  type AngularVirtualizer,
  injectVirtualizer,
  injectWindowVirtualizer,
  measureElement,
} from "@tanstack/angular-virtual";

import { ensureAngularWindowMath } from "../layout/installWindowMath";
import { injectRowPairMeasurer } from "./measureRowPair";

/** Measures an item, unless its list is not shown; see core's `shownItemSize`. */
const measureDrawn: typeof measureElement = (element, entry, instance) =>
  shownItemSize(measureElement(element, entry, instance), element, instance);

/** Measure after child cells and styles have rendered, once per attached row. */
function measureAfterRender(
  virtualizer: () => ActiveVirtualizer
): (node: Element | null) => void {
  const injector = inject(Injector);
  const lifetime = inject(DestroyRef);
  // An app that closes ends its injector first and removes its rows after.
  const app = inject(EnvironmentInjector).get(DestroyRef);
  const pending = new Set<Element | null>();
  let scheduled = false;
  lifetime.onDestroy(() => pending.clear());
  return (node) => {
    if (lifetime.destroyed || app.destroyed) return;
    pending.add(node);
    if (scheduled) return;
    scheduled = true;
    afterNextRender(
      {
        earlyRead: () => {
          scheduled = false;
          const nodes = [...pending];
          pending.clear();
          const current = virtualizer();
          for (const element of nodes) {
            if (element === null || element.isConnected)
              current.measureElement(element);
          }
        },
      },
      { injector }
    );
  };
}

/**
 * Options for `injectTableVirtualization`.
 *
 * @public
 */
export interface TableVirtualizationOptions<TRow> {
  /** Source rows from the table source. */
  readonly rows: Signal<readonly TRow[]>;
  /** Stable row key resolver. */
  readonly rowKey: (row: TRow) => string;
  /** Master switch; adapters keep this optional. */
  readonly enabled?: Signal<boolean> | boolean;
  /** Estimated row/card size in px, or a per-index reader. */
  readonly estimateSize?:
    | Signal<number | ((index: number) => number)>
    | number
    | ((index: number) => number);
  /** Extra items rendered before/after the visible window. */
  readonly overscan?: Signal<number> | number;
  /** Window virtualizer scroll margin, usually sticky header height. */
  readonly scrollMargin?: Signal<number> | number;
  /**
   * The space the list's own CSS puts between two items, in pixels. The
   * window counts it in the list's height and leaves it out of the spacers.
   */
  readonly gap?: Signal<number> | number;
  /**
   * Scroll container accessor. When provided, the virtual window tracks
   * THIS element's scrolling (a `maxHeight` box) instead of the page.
   */
  readonly getScrollElement?: () => Element | null;
  /** Called when the virtual window reaches the last source row. */
  readonly onEndReached?: () => void;
  /**
   * Whether rows can expand. With detail panels the window measures each
   * row with its panel; without them the extra observers are pure cost.
   */
  readonly expandable?: Signal<boolean> | boolean;
  /** The injector to run in. Omit to use the current injection context. */
  readonly injector?: Injector;
}

function readFlag(
  value: Signal<boolean> | boolean | undefined,
  fallback: boolean
): boolean {
  if (value === undefined) return fallback;
  return typeof value === "boolean" ? value : value();
}

function readNumber(
  value: Signal<number> | number | undefined,
  fallback: number
): number {
  if (value === undefined) return fallback;
  return typeof value === "number" ? value : value();
}

function readText(
  value: Signal<string> | string | undefined,
  fallback: string
): string {
  if (value === undefined) return fallback;
  return typeof value === "string" ? value : value();
}

/** The attribute a measured element states its index in, by default. */
const DEFAULT_INDEX_ATTRIBUTE = "data-index";

function readEstimate(
  value:
    | Signal<number | ((index: number) => number)>
    | number
    | ((index: number) => number)
    | undefined,
  fallback: number
): (index: number) => number {
  if (value === undefined) return asSizeEstimator(fallback);
  return asSizeEstimator(isSignal(value) ? value() : value);
}

/** The methods the window math and scroll helpers call on either virtualizer. */
type ActiveVirtualizer = Pick<
  AngularVirtualizer<Element, Element>,
  | "getVirtualItems"
  | "getTotalSize"
  | "itemSizeCache"
  | "measureElement"
  | "resizeItem"
  | "scrollToIndex"
>;

/**
 * How far a scroll box is scrolled when a window starts tracking it. The
 * virtualizer scrolls the box to its starting offset as it attaches, so a
 * box the reader already scrolled starts from where it is.
 */
function scrolledOffset(
  getScrollElement: (() => Element | null) | undefined
): number {
  return getScrollElement?.()?.scrollTop ?? 0;
}

function pickVirtualizer(
  elementMode: boolean,
  element: ActiveVirtualizer,
  windowVz: ActiveVirtualizer
): ActiveVirtualizer {
  return elementMode ? element : windowVz;
}

/**
 * Headless window virtualization for adapter tables. When disabled, it
 * returns every row and no spacer data, so adapters can use the same render
 * path for virtual and non-virtual tables.
 *
 * @param options - See {@link TableVirtualizationOptions}.
 * @returns The window, as a signal.
 *
 * @public
 */
export function injectTableVirtualization<TRow>(
  options: TableVirtualizationOptions<TRow>
): Signal<TableVirtualization<TRow>> {
  return injectTableVirtualizer(options).virtualization;
}

/**
 * `injectTableVirtualization`, plus the virtualizer's own scroll — what
 * the table's body needs to bring an unrendered row into the window.
 *
 * @param options - See {@link TableVirtualizationOptions}.
 * @returns The window signal and a scroll helper.
 *
 * @public
 */
export function injectTableVirtualizer<TRow>(
  options: TableVirtualizationOptions<TRow>
): {
  readonly virtualization: Signal<TableVirtualization<TRow>>;
  readonly scrollToIndex: (index: number) => void;
} {
  ensureAngularWindowMath();
  if (!options.injector) assertInInjectionContext(injectTableVirtualizer);
  const injector = options.injector ?? inject(Injector);
  return runInInjectionContext(injector, () => {
    const enabled = (): boolean => readFlag(options.enabled, false);
    const estimateSize = (): ((index: number) => number) =>
      readEstimate(options.estimateSize, DEFAULT_ROW_SIZE_PX);
    const overscan = (): number =>
      readNumber(options.overscan, VIRTUAL_OVERSCAN);
    const scrollMargin = (): number => readNumber(options.scrollMargin, 0);
    const gap = (): number => readNumber(options.gap, 0);
    const expandable = (): boolean => readFlag(options.expandable, false);
    const elementMode = options.getScrollElement !== undefined;
    // The virtualizer keeps its measurements while `getItemKey` is the same
    // function, so each list of rows brings its own: a sort moves every row
    // and leaves their number as it was.
    const { rowKey } = options;
    const getItemKey = computed(() => {
      const rows = options.rows();
      return (index: number): string => {
        const row = rows[index];
        return row === undefined ? String(index) : rowKey(row);
      };
    });

    // Both injectors must run unconditionally; exactly one is enabled.
    const windowVirtualizer = injectWindowVirtualizer(() => ({
      count: options.rows().length,
      enabled: enabled() && !elementMode,
      estimateSize: estimateSize(),
      getItemKey: getItemKey(),
      overscan: overscan(),
      scrollMargin: scrollMargin(),
      gap: gap(),
      measureElement: measureDrawn,
    }));
    const elementVirtualizer = injectVirtualizer(() => ({
      count: options.rows().length,
      enabled: enabled() && elementMode,
      scrollElement: options.getScrollElement?.() ?? undefined,
      initialOffset: () => scrolledOffset(options.getScrollElement),
      estimateSize: estimateSize(),
      getItemKey: getItemKey(),
      overscan: overscan(),
      gap: gap(),
      measureElement: measureDrawn,
    }));
    const activeVirtualizer = (): ActiveVirtualizer =>
      pickVirtualizer(elementMode, elementVirtualizer, windowVirtualizer);

    const measureElement = measureAfterRender(activeVirtualizer);
    effect(() => {
      const keyAt = getItemKey();
      trimItemSizes<number | string | bigint>(
        activeVirtualizer().itemSizeCache,
        options.rows().length,
        keyAt
      );
    });
    const endLatch = new EndReachedLatch();
    effect(() => {
      const items = activeVirtualizer().getVirtualItems();
      const active = enabled() && items.length > 0;
      if (endLatch.check(active, options.rows().length, items.at(-1)?.index)) {
        options.onEndReached?.();
      }
    });
    // A row with an open detail panel is two elements: measure them as a pair.
    const measureRowPair = injectRowPairMeasurer({
      virtualizer: activeVirtualizer,
      enabled: computed(() => enabled() && expandable()),
    });

    const virtualization = computed((): TableVirtualization<TRow> => {
      const on = enabled();
      const items = activeVirtualizer().getVirtualItems().map(virtualItemMeta);
      const active = on && items.length > 0;
      const rows = options.rows();
      const materialized = materializeWindowRows(
        rows,
        rowKey,
        on,
        active ? items : []
      );
      const vz = activeVirtualizer();
      return rowWindow({
        enabled: on,
        rows: materialized,
        count: rows.length,
        virtualizer: {
          getTotalSize: () => vz.getTotalSize(),
          measureElement,
          options: { scrollMargin: scrollMargin(), gap: gap() },
        },
        items: active ? items : [],
        estimateSize: estimateSize(),
        expandable: expandable(),
        measureRowPair: expandable() ? measureRowPair : undefined,
      });
    });

    return {
      virtualization,
      scrollToIndex: (index) => {
        activeVirtualizer().scrollToIndex(index, {
          align: "center",
          behavior: "instant",
        });
      },
    };
  });
}

/**
 * Options for `injectKeyedVirtualization`.
 *
 * @public
 */
export interface KeyedVirtualizationOptions {
  /** One key per entry, in render order. */
  readonly keys: Signal<readonly string[]>;
  /** Whether to window at all; false renders every entry. */
  readonly enabled?: Signal<boolean> | boolean;
  /** Estimated pixel height of one entry. */
  readonly estimateSize?:
    | Signal<number | ((index: number) => number)>
    | number
    | ((index: number) => number);
  /** Extra entries beyond the viewport. */
  readonly overscan?: Signal<number> | number;
  /** Where the list starts in the page, for a window-scrolled list. */
  readonly scrollMargin?: Signal<number> | number;
  /**
   * The space the list's own CSS puts between two entries, in pixels. The
   * window counts it in the list's height and leaves it out of the spacers.
   */
  readonly gap?: Signal<number> | number;
  /**
   * The attribute a measured element states its index in; `data-index` when
   * omitted. A list of card lines uses its own, and keeps `data-index` for
   * the row.
   */
  readonly indexAttribute?: Signal<string> | string;
  /** The scroll box, when the list scrolls inside one rather than the page. */
  readonly getScrollElement?: () => Element | null;
  /** Called when the virtual window reaches the last entry. */
  readonly onEndReached?: () => void;
  /**
   * How many items the list holds, when a key stands for several of them: a
   * line of cards. The end of the list is then counted in items, so a page
   * that only fills the last line still arms the next load.
   */
  readonly itemCount?: Signal<number | undefined>;
  /** The last item under the key at an index, when `itemCount` is given. */
  readonly lastItemOf?: (index: number) => number;
  /** The injector to run in. Omit to use the current injection context. */
  readonly injector?: Injector;
}

/**
 * Virtualize an opaque keyed list (e.g. grouped flat entries). Same window /
 * element modes as `injectTableVirtualization`.
 *
 * @param options - See {@link KeyedVirtualizationOptions}.
 * @returns The window, as a signal.
 *
 * @public
 */
export function injectKeyedVirtualization(
  options: KeyedVirtualizationOptions
): Signal<KeyedVirtualization> {
  return injectKeyedVirtualizer(options).virtualization;
}

/**
 * `injectKeyedVirtualization`, plus the virtualizer's own scroll.
 *
 * @param options - See {@link KeyedVirtualizationOptions}.
 * @returns The window signal and a scroll helper.
 *
 * @public
 */
export function injectKeyedVirtualizer(options: KeyedVirtualizationOptions): {
  readonly virtualization: Signal<KeyedVirtualization>;
  readonly scrollToIndex: (index: number) => void;
} {
  ensureAngularWindowMath();
  if (!options.injector) assertInInjectionContext(injectKeyedVirtualizer);
  const injector = options.injector ?? inject(Injector);
  return runInInjectionContext(injector, () => {
    const enabled = (): boolean => readFlag(options.enabled, false);
    const estimateSize = (): ((index: number) => number) =>
      readEstimate(options.estimateSize, DEFAULT_ROW_SIZE_PX);
    const overscan = (): number =>
      readNumber(options.overscan, VIRTUAL_OVERSCAN);
    const scrollMargin = (): number => readNumber(options.scrollMargin, 0);
    const gap = (): number => readNumber(options.gap, 0);
    const indexAttribute = (): string =>
      readText(options.indexAttribute, DEFAULT_INDEX_ATTRIBUTE);
    const elementMode = options.getScrollElement !== undefined;
    // A new list of keys measures again, as rows that changed places do.
    const getItemKey = computed(() => {
      const keys = options.keys();
      return (index: number): string => keys[index] ?? String(index);
    });

    const windowVirtualizer = injectWindowVirtualizer(() => ({
      count: options.keys().length,
      enabled: enabled() && !elementMode,
      estimateSize: estimateSize(),
      getItemKey: getItemKey(),
      overscan: overscan(),
      scrollMargin: scrollMargin(),
      gap: gap(),
      measureElement: measureDrawn,
      indexAttribute: indexAttribute(),
    }));
    const elementVirtualizer = injectVirtualizer(() => ({
      count: options.keys().length,
      enabled: enabled() && elementMode,
      scrollElement: options.getScrollElement?.() ?? undefined,
      initialOffset: () => scrolledOffset(options.getScrollElement),
      estimateSize: estimateSize(),
      getItemKey: getItemKey(),
      overscan: overscan(),
      gap: gap(),
      measureElement: measureDrawn,
      indexAttribute: indexAttribute(),
    }));
    const activeVirtualizer = (): ActiveVirtualizer =>
      pickVirtualizer(elementMode, elementVirtualizer, windowVirtualizer);

    const measureElement = measureAfterRender(activeVirtualizer);
    effect(() => {
      const keyAt = getItemKey();
      trimItemSizes<number | string | bigint>(
        activeVirtualizer().itemSizeCache,
        options.keys().length,
        keyAt
      );
    });
    const endLatch = new EndReachedLatch();
    // The end of the list is counted in items: where a key stands for a line
    // of cards, a page that only fills the last line leaves the key count as
    // it was, and a count of keys would never ask for the next page.
    effect(() => {
      const items = activeVirtualizer().getVirtualItems();
      const active = enabled() && items.length > 0;
      const itemCount = options.itemCount?.();
      const lastKey = items.at(-1)?.index;
      const last =
        lastKey === undefined || itemCount === undefined
          ? lastKey
          : (options.lastItemOf?.(lastKey) ?? lastKey);
      if (endLatch.check(active, itemCount ?? options.keys().length, last)) {
        options.onEndReached?.();
      }
    });

    const virtualization = computed((): KeyedVirtualization => {
      const on = enabled();
      const items = activeVirtualizer().getVirtualItems().map(virtualItemMeta);
      const vz = activeVirtualizer();
      return keyedWindow({
        enabled: on,
        count: options.keys().length,
        virtualizer: {
          getTotalSize: () => vz.getTotalSize(),
          measureElement,
          options: { scrollMargin: scrollMargin(), gap: gap() },
        },
        items: on && items.length > 0 ? items : [],
        estimateSize: estimateSize(),
      });
    });

    return {
      virtualization,
      scrollToIndex: (index) => {
        activeVirtualizer().scrollToIndex(index, {
          align: "center",
          behavior: "instant",
        });
      },
    };
  });
}
