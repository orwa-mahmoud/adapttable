/**
 * A host view mode's body: the host draws, the table supplies the rows, the
 * keyboard, selection, the active row, the states and the cells — and, when
 * the table composes `virtualize()`, a window over lines of items.
 */

import {
  DEFAULT_LINE_SIZE,
  devWarn,
  fetchNextBodyPage,
  isRtlElement,
  itemsPerLineByWidth,
  lineCount,
  lineItems,
  lineOfIndex,
  measureItemsPerLine,
  moveItemFocus,
  type ViewModeDef,
  type ViewsFeatureState,
} from "@adapttable/core/binding";
import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { FeatureSlot, useFeatureSlotFilled } from "../features/providers";
import { KEYED_WINDOW, type KeyedWindow } from "../features/slotKeys";
import { useChangedState } from "../hooks/useChangedState";
import { useIsMobile } from "../hooks/useIsMobile";
import type { KitTableProps } from "../kit/tableComposition";
import type { DataTableShellResult } from "../shell/shellContract";
import { mobileCardRegionProps } from "../virtual/mobileCardRegion";
import type {
  CustomLayoutItemProps,
  CustomLayoutRender,
  CustomLayoutView,
  CustomLayoutVirtual,
} from "./viewsContract";

/** What a click on these inside an item means for the control, not the item. */
const INTERACTIVE = "button, a, input, select, textarea, [contenteditable]";
const ITEM = '[data-adapttable-part="view-item"]';
const LINE = '[data-adapttable-part="view-line"]';
/** Enough leading items to read the first line of any realistic grid. */
const MEASURED_ITEMS = 64;

interface CustomLayoutWindowProps<TRow> {
  readonly lines: KeyedWindow;
  readonly windowRef: RefObject<KeyedWindow | undefined>;
  readonly keys: readonly string[];
  readonly rows: readonly TRow[];
  readonly perLine: number;
  readonly land: () => void;
  /** Called once the window has drawn a line to measure. */
  readonly onFirstLine: () => void;
  readonly boxRef: RefObject<HTMLDivElement | null>;
  readonly boxStyle: CSSProperties | undefined;
  readonly render: CustomLayoutRender<unknown>;
  readonly layoutOf: (
    virtual: CustomLayoutVirtual<TRow>
  ) => CustomLayoutView<TRow>;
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

/** Draw the window and publish the committed scroll and focus targets. */
function CustomLayoutWindow<TRow>({
  lines,
  windowRef,
  keys,
  rows,
  perLine,
  land,
  onFirstLine,
  boxRef,
  boxStyle,
  render,
  layoutOf,
}: CustomLayoutWindowProps<TRow>): ReactNode {
  useLayoutEffect(() => {
    windowRef.current = lines;
    return () => {
      windowRef.current = undefined;
    };
  }, [lines, windowRef]);
  useEffect(land);
  const drawn = lines.indices.length > 0;
  useLayoutEffect(() => {
    if (drawn) onFirstLine();
  }, [drawn, onFirstLine]);
  const virtual: CustomLayoutVirtual<TRow> = {
    lines: lines.indices.map((line) => ({
      key: keys[line] ?? String(line),
      index: line,
      items: lineItems(rows, line, perLine),
    })),
    before: lines.paddingTop,
    after: lines.paddingBottom,
    perLine,
    lineProps: (line) => ({
      ref: lines.measureElement,
      "data-index": line.index,
      "data-adapttable-part": "view-line",
    }),
    scrollToIndex: (index) =>
      lines.scrollToIndex?.(lineOfIndex(index, perLine)),
  };
  return (
    <div data-adapttable-part="view-body" ref={boxRef} style={boxStyle}>
      {render(layoutOf(virtual))}
    </div>
  );
}

function drawLayoutWindow<TRow>(
  props: Omit<CustomLayoutWindowProps<TRow>, "lines">
): (lines: KeyedWindow) => ReactNode {
  return function renderLayoutWindow(lines) {
    return <CustomLayoutWindow {...props} lines={lines} />;
  };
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
    const style = getComputedStyle(line);
    const gap = Number.parseFloat(style.columnGap) || 0;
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
 * The drawn layout's elements: how many items a line holds, and where a
 * keyboard move lands. A layout effect measures; handlers and effects read
 * the elements, never a render.
 */
function useLayoutStage<TRow>({
  itemsPerLine,
  modeKey,
  rows,
  windowed,
}: {
  readonly itemsPerLine: number | undefined;
  readonly modeKey: string;
  readonly rows: readonly TRow[];
  readonly windowed: boolean;
}) {
  const containerRef = useRef<HTMLElement | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const windowRef = useRef<KeyedWindow | undefined>(undefined);
  const pendingFocus = useRef<number | undefined>(undefined);
  const [measured, setMeasured] = useChangedState(1);
  const perLine = Math.max(itemsPerLine ?? measured, 1);
  const measure = useCallback(() => {
    if (itemsPerLine !== undefined) return;
    const next = measuredPerLine(containerRef.current, windowed);
    if (next !== undefined) setMeasured(next);
  }, [itemsPerLine, windowed, setMeasured]);
  const [container, setContainer] = useState<HTMLElement | null>(null);
  // One callback for every render: a new one would detach and reattach the
  // container each time, setting the state above twice per render.
  const containerElementRef = useCallback((node: HTMLElement | null) => {
    containerRef.current = node;
    setContainer(node);
  }, []);
  const observerRef = useRef<ResizeObserver | undefined>(undefined);
  const watchedItem = useRef<Element | null>(null);
  useLayoutEffect(() => {
    if (container === null || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    observerRef.current = observer;
    return () => {
      observer.disconnect();
      observerRef.current = undefined;
      watchedItem.current = null;
    };
  }, [container, measure]);
  // Measure, and watch the first drawn item beside the container: a host
  // that resizes its items changes the lines without resizing the container.
  const measureLines = useCallback(() => {
    measure();
    const observer = observerRef.current;
    const item = containerRef.current?.querySelector(ITEM) ?? null;
    if (observer === undefined || item === watchedItem.current) return;
    if (watchedItem.current !== null) observer.unobserve(watchedItem.current);
    if (item !== null) observer.observe(item);
    watchedItem.current = item;
  }, [measure]);
  // Rows, a mode or a width can each change the lines; a selection, the
  // active row or a focus move cannot, so they measure nothing. A windowed
  // layout draws its first line later and measures then.
  useLayoutEffect(measureLines, [measureLines, rows, modeKey, container]);

  // A keyboard move to an item outside the window scrolls it in; focus
  // lands once the window has drawn it.
  const landPendingFocus = (): void => {
    const target = pendingFocus.current;
    if (target === undefined) return;
    const element = itemAt(containerRef.current, target);
    if (element === null) return;
    pendingFocus.current = undefined;
    element.focus();
  };

  const focusItem = (target: number): void => {
    const element = itemAt(containerRef.current, target);
    if (element !== null) {
      element.focus();
      return;
    }
    pendingFocus.current = target;
    windowRef.current?.scrollToIndex?.(lineOfIndex(target, perLine));
  };

  return {
    perLine,
    boxRef,
    windowRef,
    containerElementRef,
    measureLines,
    landPendingFocus,
    focusItem,
    pageItems: () => pageItemsOf(containerRef.current, boxRef.current, perLine),
    scrollBox: () => boxRef.current,
  };
}

/**
 * Draw a host mode's layout in place of the table body.
 */
export function CustomLayout<TRow>({
  view,
  props,
  mode,
  state,
}: {
  readonly view: DataTableShellResult<TRow>;
  readonly props: KitTableProps<TRow>;
  readonly mode: ViewModeDef<CustomLayoutRender<unknown>>;
  readonly state: ViewsFeatureState;
}): ReactNode {
  const { source, table, chrome, labels } = view;
  const rows = source.rows;
  const rowId = chrome.getRowId;
  const autoPhone = useIsMobile(props.mobileBreakpoint);
  const phone = props.forceMobile ?? autoPhone;
  const windowFilled = useFeatureSlotFilled(KEYED_WINDOW);
  const windowed = windowFilled && source.paginationMode !== "paged";
  const inBox = props.maxHeight != null;

  const {
    perLine,
    boxRef,
    windowRef,
    containerElementRef,
    measureLines,
    landPendingFocus,
    focusItem,
    pageItems,
    scrollBox,
  } = useLayoutStage({
    itemsPerLine: mode.itemsPerLine,
    modeKey: mode.key,
    rows,
    windowed,
  });
  const [focusIndex, setFocusIndex] = useState(0);
  const rovingIndex = Math.min(focusIndex, Math.max(rows.length - 1, 0));

  const indexOf = useMemo(() => {
    const map = new Map<TRow, number>();
    rows.forEach((row, index) => map.set(row, index));
    return map;
  }, [rows]);

  const selection = table.selection;
  const { activeRowId, setActiveRow } = state;

  const itemProps = (row: TRow, index: number): CustomLayoutItemProps => {
    const id = rowId(row);
    return {
      tabIndex: index === rovingIndex ? 0 : -1,
      role: "listitem",
      "data-adapttable-part": "view-item",
      "data-adapttable-item-index": index,
      "aria-current": id === activeRowId ? "true" : undefined,
      "data-selected": selection?.isSelected(id) ? "" : undefined,
      onFocus: () => setFocusIndex(index),
      onClick: (event: MouseEvent<HTMLElement>) => {
        const item = event.currentTarget;
        const hit =
          event.target instanceof Element
            ? event.target.closest(INTERACTIVE)
            : null;
        if (hit !== null && hit !== item && item.contains(hit)) return;
        setActiveRow(id);
      },
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        // Keys typed into a control inside the item belong to that control.
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter") {
          event.preventDefault();
          setActiveRow(id);
          return;
        }
        if (event.key === " " && selection) {
          event.preventDefault();
          selection.toggle(id);
          return;
        }
        const target = moveItemFocus(index, event.key, {
          count: rows.length,
          perLine,
          pageItems: pageItems(),
          dir: isRtlElement(event.currentTarget) ? "rtl" : "ltr",
        });
        if (target === undefined) return;
        event.preventDefault();
        setFocusIndex(target);
        focusItem(target);
      },
    };
  };

  const cell = (row: TRow, key: string): ReactNode => {
    const column = chrome.allColumns.find((candidate) => candidate.key === key);
    if (column === undefined) {
      devWarn(
        `views: cell(row, "${key}") names no column. Declared columns: ${chrome.allColumns
          .map((candidate) => candidate.key)
          .join(", ")}`
      );
      return null;
    }
    return table.getCellContent(column, row, indexOf.get(row) ?? 0);
  };

  const loading = source.isLoading;
  const empty = !loading && rows.length === 0;
  const layoutOf = (
    virtual: CustomLayoutVirtual<TRow> | undefined
  ): CustomLayoutView<TRow> => ({
    rows,
    rowId,
    containerProps: {
      ref: containerElementRef,
      role: "list",
      "aria-label":
        mobileCardRegionProps(
          table.getTableProps()["aria-label"],
          labels.table,
          undefined
        )["aria-label"] ?? labels.table,
      "data-adapttable-part": "view-items",
    },
    itemProps,
    selection: selection
      ? {
          isSelected: (row: TRow) => selection.isSelected(rowId(row)),
          toggle: (row: TRow) => selection.toggle(rowId(row)),
        }
      : undefined,
    activeRowId,
    setActiveRow,
    loading,
    empty,
    noResults: empty && chrome.emptyVariant === "noResults",
    clearSearchAndFilters: chrome.clearSearchAndFilters,
    labels,
    phone,
    cell,
    virtual,
  });

  if (!windowed) {
    return (
      <div data-adapttable-part="view-body">
        {mode.render(layoutOf(undefined))}
      </div>
    );
  }

  const keys = Array.from(
    { length: lineCount(rows.length, perLine) },
    (_, line) => {
      const first = rows[line * perLine];
      return first === undefined ? String(line) : rowId(first);
    }
  );
  const boxStyle: CSSProperties | undefined = inBox
    ? { maxHeight: props.maxHeight, overflow: "auto" }
    : undefined;
  return (
    <FeatureSlot
      slot={KEYED_WINDOW}
      props={{
        keys,
        enabled: true,
        estimateSize: mode.estimateLineSize ?? DEFAULT_LINE_SIZE,
        overscan: props.virtualOverscan,
        scrollMargin: props.virtualScrollMargin,
        getScrollElement: inBox ? scrollBox : undefined,
        onEndReached: () => fetchNextBodyPage(source),
        // A key is a line of rows: the end of the list is counted in rows.
        itemCount: rows.length,
        lastItemOf: (line) => Math.min((line + 1) * perLine, rows.length) - 1,
        listRoot: boxRef,
        children: drawLayoutWindow({
          windowRef,
          keys,
          rows,
          perLine,
          land: landPendingFocus,
          onFirstLine: measureLines,
          boxRef,
          boxStyle,
          render: mode.render,
          layoutOf,
        }),
      }}
    />
  );
}
