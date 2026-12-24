/**
 * Browser measurement for a windowed body.
 *
 * Scroll position and element size stay here so viewport arithmetic does
 * not read the DOM, and a query or server entry never imports this module.
 */

/**
 * What {@link shownItemSize} asks of a virtualizer.
 *
 * @public
 */
export interface MeasuringVirtualizer<TElement, TKey> {
  /** The index an element states. */
  readonly indexFromElement: (element: TElement) => number;
  /** The sizes measured so far, by key. */
  readonly itemSizeCache: ReadonlyMap<TKey, number>;
  /** Its key and estimate readers. */
  readonly options: {
    readonly getItemKey: (index: number) => TKey;
    readonly estimateSize: (index: number) => number;
  };
}

/**
 * The size to record for a measured item. An item of a list that is not shown,
 * as in a closed tab, measures nothing: taken as its size, every row would fit
 * the window and be drawn. Such an item keeps the size it had, or its estimate.
 *
 * @param size - What the element measures.
 * @param element - The measured element.
 * @param virtualizer - The virtualizer that measures it.
 * @returns `size`, or the size already in use while the list is not shown.
 *
 * @public
 */
export function shownItemSize<TElement extends Element, TKey>(
  size: number,
  element: TElement,
  virtualizer: MeasuringVirtualizer<TElement, TKey>
): number {
  // An item the app hides in a list that is shown does take no room.
  if (size > 0 || (element.parentElement?.offsetHeight ?? 0) > 0) return size;
  const index = virtualizer.indexFromElement(element);
  const { getItemKey, estimateSize } = virtualizer.options;
  return (
    virtualizer.itemSizeCache.get(getItemKey(index)) ?? estimateSize(index)
  );
}

/** How many sizes of rows that left are kept, for the ones that come back. */
const SPARE_SIZES = 5000;

/**
 * Drop the sizes a virtualizer keeps for rows its list no longer holds, once
 * they outnumber the ones it does. The virtualizer keeps every size it ever
 * measured, and a live feed brings new rows for as long as the page is open.
 *
 * @param sizes - The virtualizer's sizes, by key.
 * @param count - How many items the list holds.
 * @param keyAt - The key of the item at an index.
 *
 * @public
 */
export function trimItemSizes<TKey>(
  sizes: Map<TKey, number>,
  count: number,
  keyAt: (index: number) => TKey
): void {
  if (sizes.size <= 2 * count + SPARE_SIZES) return;
  const held = new Set<TKey>();
  for (let index = 0; index < count; index++) held.add(keyAt(index));
  for (const key of sizes.keys()) if (!held.has(key)) sizes.delete(key);
}

/**
 * Measures each windowed row together with its open detail panel.
 *
 * A `<tr>` cannot contain its detail panel, so one item is two elements;
 * measuring the row alone reports 56px for something 300px tall and scroll
 * positions drift. Both halves are observed and their combined height is
 * reported through `resizeItem`, on every resize of either half.
 *
 * @public
 */
export class RowPairMeasureController {
  readonly #pairs = new Map<
    number,
    { row: Element | null; detail: Element | null }
  >();
  readonly #owners = new Map<Element, number>();
  #observer: ResizeObserver | null = null;
  readonly #resizeItem: ((index: number, size: number) => void) | undefined;

  /**
   * @param resizeItem - Reports an item's real size to the virtualizer.
   */
  constructor(resizeItem: ((index: number, size: number) => void) | undefined) {
    this.#resizeItem = resizeItem;
  }

  /** Report one item's combined height. */
  report(index: number): void {
    if (!this.#resizeItem) return;
    const pair = this.#pairs.get(index);
    if (!pair?.row) return;
    const total =
      pair.row.getBoundingClientRect().height +
      (pair.detail?.getBoundingClientRect().height ?? 0);
    if (total > 0) this.#resizeItem(index, total);
  }

  /**
   * Start observing. Elements attached before this runs are picked up, since
   * refs attach before effects.
   *
   * @returns A function that stops observing.
   */
  connect(): () => void {
    if (typeof ResizeObserver === "undefined") return () => undefined;
    const instance = new ResizeObserver((entries) => {
      const touched = new Set<number>();
      for (const entry of entries) {
        const index = this.#owners.get(entry.target);
        if (index !== undefined) touched.add(index);
      }
      for (const index of touched) this.report(index);
    });
    this.#observer = instance;
    for (const element of this.#owners.keys()) instance.observe(element);
    return () => {
      instance.disconnect();
      this.#observer = null;
    };
  }

  /**
   * Attach one half of an item, or detach it with `null`.
   *
   * @param index - The item.
   * @param half - The row or its detail.
   * @param node - The element, or `null`.
   */
  attach(index: number, half: "row" | "detail", node: Element | null): void {
    const pair = this.#pairs.get(index) ?? { row: null, detail: null };
    const previous = pair[half];
    if (previous && previous !== node) {
      this.#observer?.unobserve(previous);
      this.#owners.delete(previous);
    }
    pair[half] = node;
    if (pair.row || pair.detail) this.#pairs.set(index, pair);
    else this.#pairs.delete(index);
    if (node) {
      this.#owners.set(node, index);
      this.#observer?.observe(node);
    }
    // Report straight away: the first paint is when a wrong height is most
    // visible, and a resize may never come.
    this.report(index);
  }
}
