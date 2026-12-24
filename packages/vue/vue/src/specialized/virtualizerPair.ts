/**
 * The page and box virtualizers a window switches between, kept in step: the
 * one shared seam of the table body window, the keyed window and the headless
 * row window.
 */
import { shownItemSize, trimItemSizes } from "@adapttable/core/window";
import {
  elementScroll,
  measureElement,
  observeElementOffset,
  observeElementRect,
  observeWindowOffset,
  observeWindowRect,
  Virtualizer,
  windowScroll,
} from "@tanstack/virtual-core";
import { type Ref, watch, watchEffect } from "vue";

/** Measures an item, unless its list is not shown; see core's `shownItemSize`. */
const measureDrawn: typeof measureElement = (element, entry, instance) =>
  shownItemSize(measureElement(element, entry, instance), element, instance);

/** What {@link useVirtualizerPair} keeps in step. */
export interface VirtualizerPairInput {
  readonly settings: () => {
    readonly count: number;
    readonly estimateSize: (index: number) => number;
    readonly getItemKey: (index: number) => string | number;
    readonly overscan: number;
    /** The space the list's own CSS puts between two items, in pixels. */
    readonly gap?: number;
  };
  readonly enabled: () => boolean;
  /** Scroll inside a box rather than the page. */
  readonly elementMode: () => boolean;
  readonly scrollElement: () => HTMLElement | null;
  readonly scrollMargin: () => number;
  readonly active: Readonly<Ref<boolean>>;
  readonly isDisposed: () => boolean;
  /** The virtualizer moved its window. */
  readonly onChange: () => void;
  /** Its options were brought up to date. */
  readonly afterUpdate: () => void;
  /** What else attaches while the table is live. */
  readonly connect?: () => () => void;
}

/**
 * The page and box virtualizers a window switches between, kept in step:
 * one is enabled, by whether the list scrolls inside a box.
 */
export function useVirtualizerPair(input: VirtualizerPairInput): {
  readonly current: () =>
    Virtualizer<HTMLElement, Element> | Virtualizer<Window, Element>;
  readonly dispose: () => void;
} {
  const common = () => ({
    ...input.settings(),
    enabled: input.enabled(),
    onChange: input.onChange,
    measureElement: measureDrawn,
  });
  const elementVirtualizer = new Virtualizer<HTMLElement, Element>({
    ...common(),
    enabled: false,
    getScrollElement: input.scrollElement,
    // A virtualizer scrolls to its starting offset as it attaches, so it
    // starts where the reader already is.
    initialOffset: () => input.scrollElement()?.scrollTop ?? 0,
    observeElementRect,
    observeElementOffset,
    scrollToFn: elementScroll,
  });
  const pageVirtualizer = new Virtualizer<Window, Element>({
    ...common(),
    enabled: false,
    getScrollElement: () => (typeof window === "undefined" ? null : window),
    initialOffset: () => (typeof window === "undefined" ? 0 : window.scrollY),
    observeElementRect: observeWindowRect,
    observeElementOffset: observeWindowOffset,
    scrollToFn: windowScroll,
  });
  const current = ():
    Virtualizer<HTMLElement, Element> | Virtualizer<Window, Element> =>
    input.elementMode() ? elementVirtualizer : pageVirtualizer;
  watchEffect(
    () => {
      if (input.isDisposed()) return;
      const settings = common();
      elementVirtualizer.setOptions({
        ...elementVirtualizer.options,
        ...settings,
        enabled: input.enabled() && input.elementMode(),
      });
      pageVirtualizer.setOptions({
        ...pageVirtualizer.options,
        ...settings,
        enabled: input.enabled() && !input.elementMode(),
        scrollMargin: input.scrollMargin(),
      });
      elementVirtualizer._willUpdate();
      pageVirtualizer._willUpdate();
      trimItemSizes<number | string | bigint>(
        current().itemSizeCache,
        settings.count,
        settings.getItemKey
      );
      input.afterUpdate();
    },
    { flush: "post" }
  );
  watch(
    input.active,
    (active, _previous, cleanup) => {
      if (!active) return;
      const stopElement = elementVirtualizer._didMount();
      const stopPage = pageVirtualizer._didMount();
      const stopConnected = input.connect?.();
      cleanup(() => {
        stopConnected?.();
        stopElement();
        stopPage();
      });
    },
    { immediate: true, flush: "sync" }
  );
  return {
    current,
    dispose: () => {
      elementVirtualizer.setOptions({
        ...elementVirtualizer.options,
        enabled: false,
      });
      pageVirtualizer.setOptions({
        ...pageVirtualizer.options,
        enabled: false,
      });
      elementVirtualizer._willUpdate();
      pageVirtualizer._willUpdate();
    },
  };
}
