/**
 * View modes — `views()` on `@adapttable/angular/features`.
 *
 * The feature files its code with the shell: the mode and the active row in
 * URL slices before the table exists, then the runtime contribution and the
 * host body once it does. A table that never imports this never reaches it.
 */
import {
  type AdaptTableFeature,
  FEATURE_IMPLEMENTATIONS,
  injectUrlSlice,
  type ViewBodyOutlet,
  type ViewsAttachInput,
  type ViewsImplementation,
  type ViewsRuntime,
  type ViewsStateInput,
  withFeatureImplementation,
} from "@adapttable/angular";
import { type KeyedVirtualization } from "@adapttable/core";
import {
  activeRowSlice,
  activeViewMode,
  DEFAULT_LINE_SIZE,
  defaultViewMode,
  devWarn,
  isRtlElement,
  itemsPerLineByWidth,
  lineCount,
  lineItems,
  lineOfIndex,
  measureItemsPerLine,
  moveItemFocus,
  resolveViewModes,
  VIEW_MODE_LABELS,
  viewModeSlice,
  VIEWS_FEATURE,
  type ViewsContribution,
  type ViewsFeatureState,
  type ViewsOptions,
  VIRTUAL_OVERSCAN,
} from "@adapttable/core/binding";
import {
  afterRenderEffect,
  computed,
  DestroyRef,
  inject,
  runInInjectionContext,
  type Signal,
  signal,
} from "@angular/core";

import type {
  CustomLayoutItemProps,
  CustomLayoutRender,
  CustomLayoutView,
  CustomLayoutVirtual,
} from "./viewsContract";

type ErasedOptions = ViewsOptions<CustomLayoutRender<unknown>>;

interface ViewsFeature extends AdaptTableFeature {
  readonly viewOptions: ErasedOptions;
}

/** What a click on these inside an item means for the control, not the item. */
const INTERACTIVE = "button, a, input, select, textarea, [contenteditable]";
const ITEM = '[data-adapttable-part="view-item"]';
const LINE = '[data-adapttable-part="view-line"]';
/** Enough leading items to read the first line of any realistic grid. */
const MEASURED_ITEMS = 64;

function itemAt(container: Element | null, index: number): HTMLElement | null {
  return (
    container?.querySelector<HTMLElement>(
      `[data-adapttable-item-index="${String(index)}"]`
    ) ?? null
  );
}

function tableNameOf(named: unknown, fallback: string): string {
  return typeof named === "string" && named.trim() !== "" ? named : fallback;
}

/** Items on one line, read from the drawn layout. */
function measuredPerLine(
  container: Element | null,
  windowed: boolean
): number | undefined {
  if (container === null) return undefined;
  if (windowed) {
    // A layout drawn line by line puts `perLine` items on each line, so the
    // tops repeat the guess; the line's width against an item's tells.
    const line = container.querySelector<HTMLElement>(LINE);
    const item = line?.querySelector<HTMLElement>(ITEM);
    if (!line || !item) return undefined;
    const gap = Number.parseFloat(getComputedStyle(line).columnGap) || 0;
    return itemsPerLineByWidth(
      line.getBoundingClientRect().width,
      item.getBoundingClientRect().width,
      gap
    );
  }
  const items = [...container.querySelectorAll<HTMLElement>(ITEM)]
    .slice(0, MEASURED_ITEMS)
    .map((item) => ({ top: item.getBoundingClientRect().top }));
  return items.length > 0 ? measureItemsPerLine(items) : undefined;
}

/** Items Page Up and Page Down move by: the lines a viewport shows. */
function pageItemsOf(
  container: Element | null,
  box: Element | null,
  perLine: number
): number {
  const item = container?.querySelector<HTMLElement>(ITEM);
  const lineHeight = item?.getBoundingClientRect().height ?? 0;
  // A box that has not laid out yet reads 0; the page's height stands in.
  const boxHeight = box?.clientHeight ?? 0;
  const viewport = boxHeight > 0 ? boxHeight : globalThis.innerHeight;
  const lines =
    lineHeight > 0 ? Math.max(Math.floor(viewport / lineHeight), 1) : 1;
  return lines * perLine;
}

/** What a windowed line's element carries: its measure ref and its index. */
function linePropsOf(
  window: KeyedVirtualization,
  line: { readonly index: number }
): ReturnType<CustomLayoutVirtual<unknown>["lineProps"]> {
  return {
    ref: (element: Element | null) => window.measureElement?.(element),
    "data-index": line.index,
    "data-adapttable-part": "view-line",
  };
}

function attachViews<TRow>(
  input: ViewsAttachInput<TRow>,
  options: ErasedOptions,
  state: Signal<ViewsFeatureState>
): {
  readonly contribution: Signal<ViewsContribution>;
  readonly body: Signal<ViewBodyOutlet | null>;
} {
  return runInInjectionContext(input.injector, () => {
    const { table } = input;
    const modes = computed(() => resolveViewModes(options, table.labels()));
    const contribution = computed<ViewsContribution>(() => {
      const current = state();
      return {
        modes: modes().map(({ key, label }) => ({ key, label })),
        mode: current.mode,
        setMode: current.setMode,
        activeRowId: current.activeRowId,
        setActiveRow: current.setActiveRow,
      };
    });
    const host = computed(
      () => modes().find((mode) => mode.key === state().mode)?.host
    );
    const rows = computed(() => input.source().rows);
    const rowId = (row: TRow): string => table.rowKey(row);
    const container = signal<Element | null>(null);
    // A signal: the window reads its scroll box reactively, and the box
    // arrives by ref after the first render.
    const box = signal<HTMLElement | null>(null);
    /** An item a keyboard move waits for the window to draw. */
    const pendingFocus = signal<number | undefined>(undefined);
    const measured = signal(1);
    const focusIndex = signal(0);
    const perLine = computed(() =>
      Math.max(host()?.itemsPerLine ?? measured(), 1)
    );
    const inBox = input.maxHeight() !== undefined;
    const windowed = computed(
      () =>
        host() !== undefined &&
        input.lines !== undefined &&
        input.source().paginationMode !== "paged"
    );
    // A layout inside a box scrolls the box; any other follows the page.
    const margin = input.pageOffset({
      enabled: computed(() => !inBox && windowed()),
      element: box,
      injector: input.injector,
    });
    const keys = computed(() =>
      Array.from({ length: lineCount(rows().length, perLine()) }, (_, line) => {
        const first = rows()[line * perLine()];
        return first === undefined ? String(line) : rowId(first);
      })
    );
    const lines = input.lines?.({
      keys,
      enabled: windowed,
      estimateSize: computed(
        () => host()?.estimateLineSize ?? DEFAULT_LINE_SIZE
      ),
      overscan: computed(() => input.virtualOverscan() ?? VIRTUAL_OVERSCAN),
      scrollMargin: computed(() => input.virtualScrollMargin() ?? margin()),
      getScrollElement: inBox ? () => box() : undefined,
      onEndReached: () => {
        if (table.canLoadMore()) table.loadMore();
      },
      // A key is a line of rows: the end of the list is counted in rows.
      itemCount: computed(() => rows().length),
      lastItemOf: (line) => Math.min((line + 1) * perLine(), rows().length) - 1,
      injector: input.injector,
    });

    const measure = (): void => {
      if (host() === undefined || host()?.itemsPerLine !== undefined) return;
      const next = measuredPerLine(container(), windowed());
      if (next !== undefined && next !== measured()) measured.set(next);
    };
    // The window draws its first line a render after the layout. Reading
    // whether it has, not which lines, keeps a scroll from measuring.
    const drawn = computed(
      () => (lines?.virtualization().indices.length ?? 0) > 0
    );
    let observer: ResizeObserver | undefined;
    let watchedItem: Element | null = null;
    // The first drawn item beside the container: a host that resizes its
    // items changes the lines without resizing the container.
    const watchItem = (): void => {
      const item = container()?.querySelector(ITEM) ?? null;
      if (observer === undefined || item === watchedItem) return;
      if (watchedItem !== null) observer.unobserve(watchedItem);
      if (item !== null) observer.observe(item);
      watchedItem = item;
    };
    // Rows, a mode or the first line can each change the lines; a width that
    // does is the observer's.
    afterRenderEffect({
      earlyRead: () => {
        rows();
        drawn();
        measure();
        watchItem();
      },
    });
    afterRenderEffect(() => {
      const target = pendingFocus();
      if (target === undefined) return;
      rows();
      lines?.virtualization();
      const element = itemAt(container(), target);
      if (element === null) return;
      pendingFocus.set(undefined);
      element.focus();
    });
    const release = (): void => {
      observer?.disconnect();
      observer = undefined;
      watchedItem = null;
    };
    inject(DestroyRef).onDestroy(release);
    // One function for the layout's life: a new one would let the element go
    // and take it back each time the view changes.
    const containerRef = (element: Element | null): void => {
      container.set(element);
      release();
      if (element === null || typeof ResizeObserver === "undefined") return;
      // An item that leaves the window reports too, and the first one drawn
      // now takes its place.
      observer = new ResizeObserver(() => {
        measure();
        watchItem();
      });
      observer.observe(element);
    };

    const focusItem = (target: number): void => {
      focusIndex.set(target);
      const element = itemAt(container(), target);
      if (element !== null) {
        element.focus();
        return;
      }
      pendingFocus.set(target);
      lines?.scrollToIndex(lineOfIndex(target, perLine()));
    };

    const itemProps = (row: TRow, index: number): CustomLayoutItemProps => {
      const id = rowId(row);
      const selection = input.selection();
      const count = rows().length;
      const roving = Math.min(focusIndex(), Math.max(count - 1, 0));
      return {
        tabindex: index === roving ? 0 : -1,
        role: "listitem",
        "data-adapttable-part": "view-item",
        "data-adapttable-item-index": index,
        "aria-current": id === state().activeRowId ? "true" : undefined,
        "data-selected": selection?.isSelected(id) ? "" : undefined,
        onFocus: () => focusIndex.set(index),
        onClick: (event: MouseEvent) => {
          const item = event.currentTarget;
          const hit =
            event.target instanceof Element
              ? event.target.closest(INTERACTIVE)
              : null;
          if (
            hit !== null &&
            item instanceof Element &&
            hit !== item &&
            item.contains(hit)
          )
            return;
          state().setActiveRow(id);
        },
        onKeyDown: (event: KeyboardEvent) => {
          // Keys typed into a control inside the item belong to that control.
          if (event.target !== event.currentTarget) return;
          if (event.key === "Enter") {
            event.preventDefault();
            state().setActiveRow(id);
            return;
          }
          if (event.key === " " && selection) {
            event.preventDefault();
            selection.toggle(id);
            return;
          }
          const current =
            event.currentTarget instanceof HTMLElement
              ? event.currentTarget
              : null;
          const target = moveItemFocus(index, event.key, {
            count,
            perLine: perLine(),
            pageItems: pageItemsOf(container(), box(), perLine()),
            dir: current !== null && isRtlElement(current) ? "rtl" : "ltr",
          });
          if (target === undefined) return;
          event.preventDefault();
          focusItem(target);
        },
      };
    };

    // Where each row is, read for every cell a layout draws.
    const rowPlaces = computed(
      () => new Map(rows().map((row, index) => [row, index]))
    );
    const cell = (row: TRow, key: string) => {
      const columns = table.allColumns();
      const column = columns.find((candidate) => candidate.key === key);
      if (column === undefined) {
        devWarn(
          `views: cell(row, "${key}") names no column. Declared columns: ${columns
            .map((candidate) => candidate.key)
            .join(", ")}`
        );
        return undefined;
      }
      return { column, row, index: rowPlaces().get(row) ?? -1 };
    };

    const virtual = computed((): CustomLayoutVirtual<TRow> | undefined => {
      if (!windowed() || lines === undefined) return undefined;
      const window = lines.virtualization();
      return {
        lines: window.indices.map((line) => ({
          key: keys()[line] ?? String(line),
          index: line,
          items: lineItems(rows(), line, perLine()),
        })),
        before: window.paddingTop,
        after: window.paddingBottom,
        perLine: perLine(),
        lineProps: (line) => linePropsOf(window, line),
        scrollToIndex: (index) =>
          lines.scrollToIndex(lineOfIndex(index, perLine())),
      };
    });

    const view = computed((): CustomLayoutView<TRow> => {
      const source = input.source();
      const labels = table.labels();
      const selection = input.selection();
      const current = state();
      const loading = source.isLoading;
      const empty = !loading && rows().length === 0;
      // Read so the view follows a move of the roving index.
      focusIndex();
      return {
        rows: rows(),
        rowId,
        containerProps: {
          ref: containerRef,
          role: "list",
          "aria-label": tableNameOf(
            table.tableAttrs()["aria-label"],
            labels.table
          ),
          "data-adapttable-part": "view-items",
        },
        itemProps,
        selection: selection
          ? {
              isSelected: (row: TRow) => selection.isSelected(rowId(row)),
              toggle: (row: TRow) => selection.toggle(rowId(row)),
            }
          : undefined,
        activeRowId: current.activeRowId,
        setActiveRow: current.setActiveRow,
        loading,
        empty,
        noResults: empty && table.emptyVariant() === "noResults",
        clearSearchAndFilters: table.clearSearchAndFilters,
        labels,
        phone: input.phone(),
        cell,
        virtual: virtual(),
      };
    });

    const boxAttrs = {
      "data-adapttable-part": "view-body",
      ref: (element: HTMLElement | null) => box.set(element),
      style: inBox
        ? { maxHeight: input.maxHeight(), overflow: "auto" }
        : undefined,
    };
    const body = computed((): ViewBodyOutlet | null => {
      const def = host();
      if (def === undefined || table.errorState() !== undefined) return null;
      return {
        template: def.render,
        context: { $implicit: view() },
        box: boxAttrs,
      };
    });
    return { contribution, body };
  });
}

function viewsState(input: ViewsStateInput): ViewsRuntime {
  const options = (input.feature as ViewsFeature).viewOptions;
  const modes = resolveViewModes(options, VIEW_MODE_LABELS);
  const fallback = defaultViewMode(options);
  const url = {
    urlAdapter: input.urlAdapter,
    urlKey: input.urlKey,
    injector: input.injector,
  };
  const requested = injectUrlSlice(url, viewModeSlice, {
    defaultMode: fallback,
  });
  const active = injectUrlSlice(url, activeRowSlice, {});
  const state = computed<ViewsFeatureState>(() => ({
    mode: activeViewMode(modes, requested.value(), fallback).key,
    setMode: requested.set,
    activeRowId: active.value(),
    setActiveRow: active.set,
  }));
  return {
    state,
    attach: (attach) => attachViews(attach, options, state),
  };
}

/** The code `views()` files with the shell. */
const VIEWS_IMPLEMENTATION: ViewsImplementation = { state: viewsState };

/**
 * Switch the table between view modes: the built-in `table` and `cards`, and
 * layouts the host draws in place of the body with a template. The mode and
 * the active row live in the URL and in saved views.
 *
 * @param options - The host's modes and the default mode.
 * @returns The feature, ready for the table's `features`.
 * @throws When a host mode takes `table` or `cards`, a key repeats, or the
 *   default names no mode.
 *
 * @public
 */
export function views<TRow>(
  options: ViewsOptions<CustomLayoutRender<TRow>> = {}
): AdaptTableFeature {
  // Fail at the call, where the mistake is, not on first render.
  resolveViewModes(options, VIEW_MODE_LABELS);
  const feature: ViewsFeature = {
    id: VIEWS_FEATURE.id,
    labels: VIEWS_FEATURE.labels,
    viewOptions: options,
  };
  return withFeatureImplementation(
    feature,
    FEATURE_IMPLEMENTATIONS.views,
    VIEWS_IMPLEMENTATION
  );
}
