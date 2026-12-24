/**
 * A host view mode's body: the host draws, the table supplies the rows, the
 * keyboard, selection, the active row, the states and the cells — and, when
 * the table composes `virtualize()`, a window over lines of items.
 */

import {
  DEFAULT_LINE_SIZE,
  devWarn,
  fetchNextBodyPage,
  isFromPopup,
  isRtlElement,
  lineCount,
  lineItems,
  lineOfIndex,
  measuredItemsPerLine,
  moveItemFocus,
  pageItemsOf,
  tabStopItem,
  VIEW_ITEM_SELECTOR,
  type ViewModeDef,
  type ViewsFeatureState,
} from "@adapttable/core/binding";
import {
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefCallback,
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
  /** Handed the box when its scrolling loads the next page. */
  readonly loadBox: RefCallback<HTMLDivElement> | undefined;
  readonly boxStyle: CSSProperties | undefined;
  readonly render: CustomLayoutRender<unknown>;
  readonly layoutOf: (
    virtual: CustomLayoutVirtual<TRow>,
    drawn: readonly number[]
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

/** Every line, with no space around them: what a print holds. */
function everyLine(lines: KeyedWindow, count: number): KeyedWindow {
  return {
    ...lines,
    indices: Array.from({ length: count }, (_, line) => line),
    paddingTop: 0,
    paddingBottom: 0,
  };
}

/** Draw the window and publish the committed scroll and focus targets. */
function CustomLayoutWindow<TRow>({
  lines: windowed,
  windowRef,
  keys,
  rows,
  perLine,
  land,
  onFirstLine,
  boxRef,
  loadBox,
  boxStyle,
  render,
  layoutOf,
}: CustomLayoutWindowProps<TRow>): ReactNode {
  const lines =
    windowed.printing === true ? everyLine(windowed, keys.length) : windowed;
  const bindBox = useCallback(
    (node: HTMLDivElement | null) => {
      boxRef.current = node;
      loadBox?.(node);
    },
    [boxRef, loadBox]
  );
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
    <div data-adapttable-part="view-body" ref={bindBox} style={boxStyle}>
      {render(layoutOf(virtual, lines.indices))}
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
    const next = measuredItemsPerLine(containerRef.current, windowed);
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
  // Measure, and watch the first drawn item beside the container: a host
  // that resizes its items changes the lines without resizing the container.
  const measureLines = useCallback(() => {
    measure();
    const observer = observerRef.current;
    const item =
      containerRef.current?.querySelector(VIEW_ITEM_SELECTOR) ?? null;
    if (observer === undefined || item === watchedItem.current) return;
    if (watchedItem.current !== null) observer.unobserve(watchedItem.current);
    if (item !== null) observer.observe(item);
    watchedItem.current = item;
  }, [measure]);
  useLayoutEffect(() => {
    if (container === null || typeof ResizeObserver === "undefined") return;
    // An item that leaves the window reports too, and the first one drawn now
    // takes its place.
    const observer = new ResizeObserver(measureLines);
    observer.observe(container);
    observerRef.current = observer;
    return () => {
      observer.disconnect();
      observerRef.current = undefined;
      watchedItem.current = null;
    };
  }, [container, measureLines]);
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
  // A table that still loads by the marker below it loads by this box
  // instead: the marker stays in view however many rows the box holds.
  const { virtualScrollRef } = view.tableProps;
  const loadBox = inBox && view.canLoadMore ? virtualScrollRef : undefined;
  const [focusIndex, setFocusIndex] = useState(0);

  const indexOf = useMemo(() => {
    const map = new Map<TRow, number>();
    rows.forEach((row, index) => map.set(row, index));
    return map;
  }, [rows]);

  // Kept while the rows and the lines are: the window measures a new list of
  // keys from the start, and a focus move or a selection changes neither.
  const keys = useMemo(
    () =>
      Array.from(
        { length: windowed ? lineCount(rows.length, perLine) : 0 },
        (_, line) => {
          const first = rows[line * perLine];
          return first === undefined ? String(line) : rowId(first);
        }
      ),
    [windowed, rows, perLine, rowId]
  );

  const selection = table.selection;
  const { activeRowId, setActiveRow } = state;

  const itemPropsOf = (
    row: TRow,
    index: number,
    rovingIndex: number
  ): CustomLayoutItemProps => {
    const id = rowId(row);
    return {
      tabIndex: index === rovingIndex ? 0 : -1,
      role: "listitem",
      "data-adapttable-part": "view-item",
      "data-adapttable-item-index": index,
      "aria-current": id === activeRowId ? "true" : undefined,
      "data-selected": selection?.isSelected(id) ? "" : undefined,
      // A layout may call it from a handler of its own, without the event.
      onFocus: (event?: FocusEvent<HTMLElement>) => {
        if (event && isFromPopup(event.currentTarget, event.target)) return;
        setFocusIndex(index);
      },
      onClick: (event: MouseEvent<HTMLElement>) => {
        const item = event.currentTarget;
        if (isFromPopup(item, event.target)) return;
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
    virtual?: CustomLayoutVirtual<TRow>,
    drawn?: readonly number[]
  ): CustomLayoutView<TRow> => {
    const rovingIndex = tabStopItem(focusIndex, rows.length, perLine, drawn);
    return {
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
      itemProps: (row, index) => itemPropsOf(row, index, rovingIndex),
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
    };
  };

  if (!windowed) {
    return (
      <div data-adapttable-part="view-body">{mode.render(layoutOf())}</div>
    );
  }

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
        printBox: () => (inBox ? boxRef.current : null),
        children: drawLayoutWindow({
          windowRef,
          keys,
          rows,
          perLine,
          land: landPendingFocus,
          onFirstLine: measureLines,
          boxRef,
          loadBox,
          boxStyle,
          render: mode.render,
          layoutOf,
        }),
      }}
    />
  );
}
