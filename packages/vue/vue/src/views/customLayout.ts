/**
 * A host view mode's body: the host draws, the table supplies the rows, the
 * keyboard, selection, the active row, the states and the cells — and, when
 * the table composes `virtualize()`, a window over lines of items.
 */
import {
  DEFAULT_LINE_SIZE,
  devWarn,
  isRtlElement,
  itemsPerLineByWidth,
  lineCount,
  lineItems,
  lineOfIndex,
  measureItemsPerLine,
  measureWindowScrollMargin,
  moveItemFocus,
  type ViewModeDef,
} from "@adapttable/core/binding";
import type { FeatureMountContext } from "@adapttable/vue";
import {
  computed,
  type ComputedRef,
  effectScope,
  h,
  onScopeDispose,
  shallowRef,
  toValue,
  type VNodeChild,
  watch,
} from "vue";

import { renderCell } from "../columnDef";
import { useViewportMobile } from "../source/sourceLifecycle";
import {
  type CustomLayoutItemProps,
  type CustomLayoutRender,
  type CustomLayoutView,
  type CustomLayoutVirtual,
  keyedWindowKey,
  type KeyedWindowModel,
} from "./contracts";

/** What a click on these inside an item means for the control, not the item. */
const INTERACTIVE = "button, a, input, select, textarea, [contenteditable]";
const ITEM = '[data-adapttable-part="view-item"]';
const LINE = '[data-adapttable-part="view-line"]';
/** Enough leading items to read the first line of any realistic grid. */
const MEASURED_ITEMS = 64;

/** The table's accessible name, else the default table label. */
function tableNameOf(named: unknown, fallback: string): string {
  return typeof named === "string" && named.trim() !== "" ? named : fallback;
}

function asElement(value: unknown): HTMLElement | null {
  return value instanceof HTMLElement ? value : null;
}

function itemAt(
  container: HTMLElement | null,
  index: number
): HTMLElement | null {
  return (
    container?.querySelector<HTMLElement>(
      `[data-adapttable-item-index="${String(index)}"]`
    ) ?? null
  );
}

/** Items on one line, read from the drawn layout. */
function measuredPerLine(
  container: HTMLElement | null,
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
  container: HTMLElement | null,
  box: HTMLElement | null,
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

/**
 * The render function for a host mode's body, built in the feature's mount
 * scope. Returns `undefined` from the render while a built-in mode shows.
 */
export function useCustomLayout<TRow>(input: {
  readonly context: FeatureMountContext<TRow>;
  readonly mode: ComputedRef<
    ViewModeDef<CustomLayoutRender<unknown>> | undefined
  >;
  readonly activeRowId: ComputedRef<string | undefined>;
  readonly setActiveRow: (id: string | undefined) => void;
}): () => VNodeChild {
  const { context, mode } = input;
  // The viewport's answer before `cards` applies: the host's forced
  // value, else the media query.
  const viewport = useViewportMobile(() => context.options.value);
  const phone = computed(
    () => toValue(context.options.value.forceMobile) ?? viewport.value
  );
  const container = shallowRef<HTMLElement | null>(null);
  const measured = shallowRef(1);
  const focusIndex = shallowRef(0);
  let pendingFocus: number | undefined;
  const rows = computed(() => context.source.value.rows);
  const rowId = (row: TRow): string => context.table.rowKey(row);
  const perLine = computed(() =>
    Math.max(mode.value?.itemsPerLine ?? measured.value, 1)
  );
  const options = computed(
    () =>
      context.options.value as {
        readonly maxHeight?: number | string;
        readonly virtualOverscan?: number;
        readonly virtualScrollMargin?: number;
      }
  );
  const scrollBox = (): HTMLElement | null =>
    context.root.value?.querySelector<HTMLElement>(
      '[data-adapttable-part="scroll-box"]'
    ) ?? null;

  // The window, when `virtualize()` offers one and the table is not paged.
  const makeWindow = context.state.get(keyedWindowKey());
  const windowed = computed(
    () =>
      mode.value !== undefined &&
      makeWindow.value !== undefined &&
      context.source.value.paginationMode !== "paged"
  );
  const keys = computed(() =>
    Array.from(
      { length: lineCount(rows.value.length, perLine.value) },
      (_, line) => {
        const first = rows.value[line * perLine.value];
        return first === undefined ? String(line) : rowId(first);
      }
    )
  );
  const window = shallowRef<{ readonly value: KeyedWindowModel } | undefined>();
  watch(
    [makeWindow, windowed],
    ([make, on], _previous, cleanup) => {
      window.value = undefined;
      if (make === undefined || !on) return;
      const scope = effectScope();
      window.value = scope.run(() =>
        make({
          keys: () => keys.value,
          estimateSize: () => mode.value?.estimateLineSize ?? DEFAULT_LINE_SIZE,
          overscan: () => options.value.virtualOverscan,
          elementMode: () => options.value.maxHeight !== undefined,
          scrollElement: scrollBox,
          scrollMargin: () =>
            options.value.virtualScrollMargin ??
            measureWindowScrollMargin(container.value),
          active: () => context.active.value,
          onEndReached: () => {
            if (context.table.canLoadMore.value) context.table.loadMore();
          },
          // A key is a line of rows: the end of the list is counted in rows.
          itemCount: () => rows.value.length,
          lastItemOf: (line) =>
            Math.min((line + 1) * perLine.value, rows.value.length) - 1,
        })
      );
      cleanup(() => scope.stop());
    },
    { immediate: true, flush: "sync" }
  );

  const measure = (): void => {
    if (mode.value === undefined || mode.value.itemsPerLine !== undefined)
      return;
    const next = measuredPerLine(container.value, windowed.value);
    if (next !== undefined && next !== measured.value) measured.value = next;
  };
  let observer: ResizeObserver | undefined;
  let watchedItem: Element | null = null;
  // The first drawn item is watched beside the container: a host that resizes
  // its items changes the lines without resizing the container.
  const watchFirstItem = (): void => {
    const item = container.value?.querySelector(ITEM) ?? null;
    if (observer === undefined || item === watchedItem) return;
    if (watchedItem !== null) observer.unobserve(watchedItem);
    if (item !== null) observer.observe(item);
    watchedItem = item;
  };
  watch(
    container,
    (node, _previous, cleanup) => {
      if (node === null || typeof ResizeObserver === "undefined") return;
      const own = new ResizeObserver(measure);
      own.observe(node);
      observer = own;
      cleanup(() => {
        own.disconnect();
        observer = undefined;
        watchedItem = null;
      });
    },
    { flush: "post" }
  );
  // After every patch: rows, a mode or a width can each change the lines,
  // and a keyboard move may wait on an item the window has now drawn.
  watch(
    [rows, container, () => window.value?.value, mode],
    () => {
      measure();
      watchFirstItem();
      if (pendingFocus === undefined) return;
      const element = itemAt(container.value, pendingFocus);
      if (element === null) return;
      pendingFocus = undefined;
      element.focus();
    },
    { flush: "post", immediate: true }
  );
  onScopeDispose(() => {
    container.value = null;
  });

  const focusItem = (target: number): void => {
    focusIndex.value = target;
    const element = itemAt(container.value, target);
    if (element !== null) {
      element.focus();
      return;
    }
    pendingFocus = target;
    window.value?.value.scrollToIndex(lineOfIndex(target, perLine.value));
  };

  // The one item Tab stops at: the last one focused, else the first item drawn
  // when a scroll has taken that one out of the window.
  const rovingIndex = computed(() => {
    const last = Math.min(focusIndex.value, Math.max(rows.value.length - 1, 0));
    const lines = windowed.value ? window.value?.value.indices : undefined;
    const first = lines?.[0];
    return first === undefined ||
      lines?.includes(lineOfIndex(last, perLine.value))
      ? last
      : first * perLine.value;
  });

  const itemProps = (row: TRow, index: number): CustomLayoutItemProps => {
    const id = rowId(row);
    const selection = (context.rowSelection ?? context.selection)?.value;
    const count = rows.value.length;
    return {
      tabindex: index === rovingIndex.value ? 0 : -1,
      role: "listitem",
      "data-adapttable-part": "view-item",
      "data-adapttable-item-index": index,
      "aria-current": id === input.activeRowId.value ? "true" : undefined,
      "data-selected": selection?.isSelected(id) ? "" : undefined,
      onFocus: () => {
        focusIndex.value = index;
      },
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
        input.setActiveRow(id);
      },
      onKeydown: (event: KeyboardEvent) => {
        // Keys typed into a control inside the item belong to that control.
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter") {
          event.preventDefault();
          input.setActiveRow(id);
          return;
        }
        if (event.key === " " && selection) {
          event.preventDefault();
          selection.toggle(id);
          return;
        }
        const current = asElement(event.currentTarget);
        const target = moveItemFocus(index, event.key, {
          count,
          perLine: perLine.value,
          pageItems: pageItemsOf(container.value, scrollBox(), perLine.value),
          dir: current !== null && isRtlElement(current) ? "rtl" : "ltr",
        });
        if (target === undefined) return;
        event.preventDefault();
        focusItem(target);
      },
    };
  };

  const cell = (row: TRow, key: string): VNodeChild => {
    const columns = context.table.allColumns.value;
    const column = columns.find((candidate) => candidate.key === key);
    if (column === undefined) {
      devWarn(
        `views: cell(row, "${key}") names no column. Declared columns: ${columns
          .map((candidate) => candidate.key)
          .join(", ")}`
      );
      return null;
    }
    return renderCell({
      row,
      rowIndex: rows.value.indexOf(row),
      column,
      value: context.table.cellValue(column, row),
    });
  };

  const virtualOf = (lines: KeyedWindowModel): CustomLayoutVirtual<TRow> => ({
    lines: lines.indices.map((line) => ({
      key: keys.value[line] ?? String(line),
      index: line,
      items: lineItems(rows.value, line, perLine.value),
    })),
    before: lines.paddingTop,
    after: lines.paddingBottom,
    perLine: perLine.value,
    lineProps: (line) => ({
      ref: (element: unknown) => lines.measureElement?.(asElement(element)),
      "data-index": line.index,
      "data-adapttable-part": "view-line",
    }),
    scrollToIndex: (index) =>
      lines.scrollToIndex(lineOfIndex(index, perLine.value)),
  });

  return () => {
    const def = mode.value;
    if (def === undefined) return undefined;
    const table = context.table;
    const source = context.source.value;
    const labels = table.labels.value;
    const selection = (context.rowSelection ?? context.selection)?.value;
    const loading = source.isLoading;
    const empty = !loading && rows.value.length === 0;
    const lines = windowed.value ? window.value?.value : undefined;
    const view: CustomLayoutView<TRow> = {
      rows: rows.value,
      rowId,
      containerProps: {
        ref: (element: unknown) => {
          container.value = asElement(element);
        },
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
      activeRowId: input.activeRowId.value,
      setActiveRow: input.setActiveRow,
      loading,
      empty,
      noResults: empty && table.emptyVariant.value === "noResults",
      clearSearchAndFilters: table.clearSearchAndFilters,
      labels,
      phone: phone.value,
      cell,
      virtual: lines ? virtualOf(lines) : undefined,
    };
    return h("div", { "data-adapttable-part": "view-body" }, [
      def.render(view),
    ]);
  };
}
