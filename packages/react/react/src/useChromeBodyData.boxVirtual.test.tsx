/**
 * A virtual window inside a maxHeight box extends itself at the BOX's
 * scroll end. The page-level affordances must therefore disappear: the
 * box never grows, so an IntersectionObserver sentinel below it would
 * stay visible and fire forever (the runaway `page=160` bug), and a
 * Load-more button appends rows the window doesn't even show.
 */
import { useVirtualizer, useWindowVirtualizer } from "@tanstack/react-virtual";
import { render, renderHook } from "@testing-library/react";
import { act, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { type TableChrome } from "./chrome/tableChromeContract";
import type { ColumnDef } from "./columnDef";
import { ChromeExtrasGate } from "./features/chromeExtrasGate";
import { pinnedSummaryRows } from "./features/factories";
import { useFeatureState } from "./features/featureState";
import { grouping } from "./features/grouping";
import { FeatureProviders } from "./features/providers";
import { rowPinning } from "./features/row-pinning";
import {
  GROUPING_STATE,
  type GroupingState,
  ROW_PINNING_STATE,
  TREE_STATE,
  type TreeState,
} from "./features/stateKeys";
import { applyTableFeatures, type TableFeature } from "./features/tableFeature";
import { tree } from "./features/tree";
import { testCards, WithCards } from "./internal/testCards.test-utils";
import type { RowPinningState } from "./rows/rowPinning";
import { useFrontendData } from "./source/useFrontendData";
import { createMemoryAdapter } from "./url/adapter";
import { useTableChrome } from "./useTableChrome";
import type { ChromeBodyData } from "./virtual/chromeBodyShared";
import { useVirtualChromeBodyData } from "./virtual/windowForwards";

function renderLiveBody<TRow>(
  features: readonly TableFeature<TRow>[],
  build: () => Parameters<typeof useTableChrome<TRow>>[0]
) {
  const applied = applyTableFeatures({ features });
  const box: {
    current: {
      chrome: TableChrome<TRow>;
      body: ChromeBodyData<TRow>;
      rowPinning: RowPinningState<unknown> | undefined;
      grouping: GroupingState<TRow> | undefined;
      tree: TreeState<TRow> | undefined;
    };
  } = {
    current: undefined as unknown as {
      chrome: TableChrome<TRow>;
      body: ChromeBodyData<TRow>;
      rowPinning: RowPinningState<unknown> | undefined;
      grouping: GroupingState<TRow> | undefined;
      tree: TreeState<TRow> | undefined;
    },
  };
  function BodyInner({
    chrome,
    props,
  }: {
    chrome: TableChrome<TRow>;
    props: Parameters<typeof useTableChrome<TRow>>[0];
  }): ReactNode {
    const body = useVirtualChromeBodyData(chrome, props);
    const rowPinning = useFeatureState(ROW_PINNING_STATE);
    const grouping = useFeatureState(GROUPING_STATE) as
      GroupingState<TRow> | undefined;
    const tree = useFeatureState(TREE_STATE) as TreeState<TRow> | undefined;
    box.current = { chrome, body, rowPinning, grouping, tree };
    return null;
  }
  function Probe() {
    const props = { ...applied, ...build() };
    const base = useTableChrome<TRow>(props);
    return (
      <ChromeExtrasGate chrome={base} props={props}>
        {(chrome) => <BodyInner chrome={chrome} props={props} />}
      </ChromeExtrasGate>
    );
  }
  render(
    <FeatureProviders props={applied}>
      <Probe />
    </FeatureProviders>
  );
  return { result: box };
}

vi.mock("@tanstack/react-virtual", () => ({
  measureElement: vi.fn(),
  useWindowVirtualizer: vi.fn(),
  useVirtualizer: vi.fn(),
}));

interface Row {
  id: string;
  name: string;
}

const ROWS: Row[] = Array.from({ length: 60 }, (_, i) => ({
  id: String(i),
  name: `Row ${i}`,
}));
const cols: ColumnDef<Row>[] = [{ key: "name" }];

const ACTIVE_WINDOW = {
  getVirtualItems: () => [{ index: 0, start: 0, end: 48, key: "0" }],
  getTotalSize: () => 2880,
  itemSizeCache: new Map(),
  measureElement: vi.fn(),
  options: { scrollMargin: 0 },
};
const IDLE = {
  getVirtualItems: () => [],
  getTotalSize: () => 0,
  itemSizeCache: new Map(),
  measureElement: vi.fn(),
  options: { scrollMargin: 0 },
};

function renderBody(maxHeight: number | undefined) {
  const adapter = createMemoryAdapter("");
  return renderHook(() => {
    const source = useFrontendData<Row>({
      data: ROWS,
      columns: cols,
      urlAdapter: adapter,
      paginationMode: "infinite",
    });
    const props = {
      source,
      columns: cols,
      rowKey: (r: Row) => r.id,
      virtualize: true,
      maxHeight,
    };
    const chrome = useTableChrome<Row>(props);
    return useVirtualChromeBodyData(chrome, props);
  });
}

describe("box-virtual suppresses the page-level load-more affordances", () => {
  beforeEach(() => {
    vi.mocked(useWindowVirtualizer).mockReturnValue(
      IDLE as unknown as ReturnType<typeof useWindowVirtualizer>
    );
    vi.mocked(useVirtualizer).mockReturnValue(
      IDLE as unknown as ReturnType<typeof useVirtualizer>
    );
  });

  it("an active window INSIDE a maxHeight box turns canLoadMore off", () => {
    vi.mocked(useVirtualizer).mockReturnValue(
      ACTIVE_WINDOW as unknown as ReturnType<typeof useVirtualizer>
    );
    const { result } = renderBody(380);
    expect(result.current.virtualization.enabled).toBe(true);
    expect(result.current.canLoadMore).toBe(false);
  });

  it("window-mode virtualization (no box) keeps the sentinel", () => {
    vi.mocked(useWindowVirtualizer).mockReturnValue(
      ACTIVE_WINDOW as unknown as ReturnType<typeof useWindowVirtualizer>
    );
    const { result } = renderBody(undefined);
    expect(result.current.virtualization.enabled).toBe(true);
    expect(result.current.canLoadMore).toBe(true);
  });

  it("window mode feeds TanStack the measured list offset as scrollMargin", () => {
    vi.mocked(useWindowVirtualizer).mockReturnValue(
      ACTIVE_WINDOW as unknown as ReturnType<typeof useWindowVirtualizer>
    );
    const { result } = renderBody(undefined);
    const box = document.createElement("div");
    const body = document.createElement("div");
    body.setAttribute("data-adapttable-part", "tbody");
    box.appendChild(body);
    vi.spyOn(body, "getBoundingClientRect").mockReturnValue({
      top: 280,
      left: 0,
      right: 0,
      bottom: 280,
      width: 0,
      height: 0,
      x: 0,
      y: 280,
      toJSON: () => ({}),
    });
    vi.spyOn(window, "scrollY", "get").mockReturnValue(20);

    act(() => {
      result.current.virtualScrollRef(box);
    });

    expect(useWindowVirtualizer).toHaveBeenCalledWith(
      expect.objectContaining({ scrollMargin: 300 })
    );
  });
});

describe("useVirtualChromeBodyData with row grouping", () => {
  beforeEach(() => {
    vi.mocked(useWindowVirtualizer).mockReturnValue(
      IDLE as unknown as ReturnType<typeof useWindowVirtualizer>
    );
    vi.mocked(useVirtualizer).mockReturnValue(
      IDLE as unknown as ReturnType<typeof useVirtualizer>
    );
  });

  it("windows groupingEntries and disables leaf row virtualization", () => {
    const groupedRows: Row[] = [
      { id: "1", name: "Alice" },
      { id: "2", name: "Bob" },
      { id: "3", name: "Cara" },
    ];
    const groupCols: ColumnDef<Row>[] = [
      { key: "name" },
      { key: "team", accessor: () => "A" },
    ];
    // Force every row into the same group via a constant accessor.
    groupCols[1] = { key: "team", accessor: () => "A" };

    vi.mocked(useWindowVirtualizer).mockReturnValue({
      getVirtualItems: () => [
        { index: 0, start: 0, end: 48, key: "group:A" },
        { index: 1, start: 48, end: 96, key: "1" },
      ],
      getTotalSize: () => 400,
      itemSizeCache: new Map(),
      measureElement: vi.fn(),
      options: { scrollMargin: 0 },
    } as unknown as ReturnType<typeof useWindowVirtualizer>);

    const adapter = createMemoryAdapter("");
    const { result } = renderLiveBody([grouping("team")], () => {
      const source = useFrontendData<Row>({
        data: groupedRows,
        columns: groupCols,
        urlAdapter: adapter,
        paginationMode: "infinite",
      });
      return {
        source,
        columns: groupCols,
        rowKey: (r: Row) => r.id,
        virtualize: true as const,
        groupBy: "team",
      };
    });

    expect(result.current.grouping).toBeDefined();
    expect(result.current.body.groupingEntries).toBeDefined();
    expect(result.current.body.groupingEntries!).toHaveLength(2);
    // Leaf row virtualization is off while grouping is armed — the keyed
    // group window owns the spacers instead.
    expect(result.current.body.virtualization.rows).toEqual([]);
    expect(result.current.body.virtualization.enabled).toBe(true);
  });
});

describe("useVirtualChromeBodyData with tree data", () => {
  beforeEach(() => {
    vi.mocked(useWindowVirtualizer).mockReturnValue(
      IDLE as unknown as ReturnType<typeof useWindowVirtualizer>
    );
    vi.mocked(useVirtualizer).mockReturnValue(
      IDLE as unknown as ReturnType<typeof useVirtualizer>
    );
  });

  it("windows the tree's entries instead of the source rows", () => {
    // A tree's visible list is its own — the row virtualizer counts source
    // rows, so without a keyed window over the entries a 50,000-row hierarchy
    // renders 50,000 rows.
    vi.mocked(useWindowVirtualizer).mockReturnValue({
      getVirtualItems: () => [
        { index: 0, start: 0, end: 48, key: "1" },
        { index: 1, start: 48, end: 96, key: "2" },
      ],
      getTotalSize: () => 400,
      itemSizeCache: new Map(),
      measureElement: vi.fn(),
      options: { scrollMargin: 0 },
    } as unknown as ReturnType<typeof useWindowVirtualizer>);

    const adapter = createMemoryAdapter("");
    const { result } = renderLiveBody(
      [
        tree({
          getParentId: (row: Row) =>
            row.id === "0" ? undefined : String(Number(row.id) - 1),
        }),
      ],
      () => {
        const source = useFrontendData<Row>({
          data: ROWS,
          columns: cols,
          urlAdapter: adapter,
          paginationMode: "infinite",
        });
        return {
          source,
          columns: cols,
          rowKey: (r: Row) => r.id,
          virtualize: true as const,
          getParentId: (row: Row) =>
            row.id === "0" ? undefined : String(Number(row.id) - 1),
          expandedIds: ROWS.map((row) => row.id),
        };
      }
    );

    // One entry per row the source handed over — the whole walked tree.
    expect(result.current.tree?.entries).toHaveLength(
      result.current.chrome.source.rows.length
    );
    // The body renders the window, not the walked tree.
    expect(result.current.body.treeEntries).toHaveLength(2);
    // Leaf row virtualization is off while a tree is armed — the keyed entry
    // window owns the spacers instead.
    expect(result.current.body.virtualization.rows).toEqual([]);
    expect(result.current.body.virtualization.enabled).toBe(true);
  });

  it("leaves a flat table's rows to the row virtualizer", () => {
    const { result } = renderBody(undefined);
    expect(result.current.treeEntries).toBeUndefined();
  });
});

describe("useVirtualChromeBodyData rowHeight estimate", () => {
  beforeEach(() => {
    vi.mocked(useWindowVirtualizer).mockReturnValue(
      IDLE as unknown as ReturnType<typeof useWindowVirtualizer>
    );
    vi.mocked(useVirtualizer).mockReturnValue(
      IDLE as unknown as ReturnType<typeof useVirtualizer>
    );
  });

  it("reads a per-row height on a flat table", () => {
    const adapter = createMemoryAdapter("");
    renderHook(() => {
      const source = useFrontendData<Row>({
        data: ROWS,
        columns: cols,
        urlAdapter: adapter,
        paginationMode: "infinite",
      });
      const props = {
        source,
        columns: cols,
        rowKey: (r: Row) => r.id,
        virtualize: true as const,
        rowHeight: (row: Row) => (row.id === "0" ? 80 : 40),
      };
      const chrome = useTableChrome<Row>(props);
      return useVirtualChromeBodyData(chrome, props);
    });
    const estimate = vi.mocked(useWindowVirtualizer).mock.calls.at(-1)![0]
      .estimateSize;
    expect(estimate(0)).toBe(80);
    expect(estimate(1)).toBe(40);
    expect(estimate(999)).toBe(56);
  });

  it("uses a constant height for every slot", () => {
    const adapter = createMemoryAdapter("");
    renderHook(() => {
      const source = useFrontendData<Row>({
        data: ROWS,
        columns: cols,
        urlAdapter: adapter,
        paginationMode: "infinite",
      });
      const props = {
        source,
        columns: cols,
        rowKey: (r: Row) => r.id,
        virtualize: true as const,
        rowHeight: 48,
      };
      const chrome = useTableChrome<Row>(props);
      return useVirtualChromeBodyData(chrome, props);
    });
    const estimate = vi.mocked(useWindowVirtualizer).mock.calls.at(-1)![0]
      .estimateSize;
    expect(estimate(0)).toBe(48);
    expect(estimate(9)).toBe(48);
  });

  it("skips group headers and extras when grouping is on", () => {
    const groupedRows: Row[] = [
      { id: "1", name: "Alice" },
      { id: "2", name: "Bob" },
    ];
    const groupCols: ColumnDef<Row>[] = [
      { key: "name" },
      { key: "team", accessor: () => "A" },
    ];
    const adapter = createMemoryAdapter("");
    renderLiveBody([grouping("team")], () => {
      const source = useFrontendData<Row>({
        data: groupedRows,
        columns: groupCols,
        urlAdapter: adapter,
        paginationMode: "infinite",
      });
      return {
        source,
        columns: groupCols,
        rowKey: (r: Row) => r.id,
        virtualize: true as const,
        groupBy: "team",
        rowHeight: (row: Row) => (row.id === "1" ? 90 : 40),
      };
    });
    const estimate = vi.mocked(useWindowVirtualizer).mock.calls.at(-1)![0]
      .estimateSize;
    // Index 0 is the group header — not a data row.
    expect(estimate(0)).toBe(56);
    expect(estimate(1)).toBe(90);
  });

  it("reads the walked tree entry at the virtualizer index", () => {
    const adapter = createMemoryAdapter("");
    renderHook(() => {
      const source = useFrontendData<Row>({
        data: ROWS.slice(0, 3),
        columns: cols,
        urlAdapter: adapter,
        paginationMode: "infinite",
      });
      const props = {
        source,
        columns: cols,
        rowKey: (r: Row) => r.id,
        virtualize: true as const,
        getParentId: (row: Row) =>
          row.id === "0" ? undefined : String(Number(row.id) - 1),
        expandedIds: ["0", "1", "2"],
        rowHeight: (row: Row) => (row.id === "1" ? 72 : 40),
      };
      const chrome = useTableChrome<Row>(props);
      return useVirtualChromeBodyData(chrome, props);
    });
    const estimate = vi.mocked(useWindowVirtualizer).mock.calls.at(-1)![0]
      .estimateSize;
    expect(estimate(0)).toBe(40);
    expect(estimate(1)).toBe(72);
    expect(estimate(99)).toBe(56);
  });
});

describe("useVirtualChromeBodyData mobile card measurement", () => {
  beforeEach(() => {
    vi.mocked(useWindowVirtualizer).mockReturnValue(
      IDLE as unknown as ReturnType<typeof useWindowVirtualizer>
    );
    vi.mocked(useVirtualizer).mockReturnValue(
      IDLE as unknown as ReturnType<typeof useVirtualizer>
    );
  });

  it("measures a mobile card as one element even when row detail is set", () => {
    vi.mocked(useWindowVirtualizer).mockReturnValue(
      ACTIVE_WINDOW as unknown as ReturnType<typeof useWindowVirtualizer>
    );
    const adapter = createMemoryAdapter("");
    const { result } = renderHook(
      () => {
        const source = useFrontendData<Row>({
          data: ROWS,
          columns: cols,
          urlAdapter: adapter,
          paginationMode: "infinite",
        });
        const props = {
          source,
          columns: cols,
          rowKey: (r: Row) => r.id,
          virtualize: true as const,
          forceMobile: true,
          renderRowDetail: () => "detail",
        };
        const chrome = useTableChrome<Row>(props);
        return useVirtualChromeBodyData(chrome, props);
      },
      { wrapper: WithCards }
    );
    // Cards nest the detail inside the card, so the card is the item: one
    // element handed to the virtualizer, never a pair.
    const measure = result.current.virtualization.measureElement;
    const card = document.createElement("li");
    card.dataset.index = "0";
    measure?.(card);
    expect(ACTIVE_WINDOW.measureElement).toHaveBeenCalledWith(card);
    expect(result.current.virtualization.measureRowPair).toBeUndefined();
  });

  it("measures a desktop row as a pair when row detail is set", () => {
    vi.mocked(useWindowVirtualizer).mockReturnValue(
      ACTIVE_WINDOW as unknown as ReturnType<typeof useWindowVirtualizer>
    );
    const adapter = createMemoryAdapter("");
    const { result } = renderHook(() => {
      const source = useFrontendData<Row>({
        data: ROWS,
        columns: cols,
        urlAdapter: adapter,
        paginationMode: "infinite",
      });
      const props = {
        source,
        columns: cols,
        rowKey: (r: Row) => r.id,
        virtualize: true as const,
        forceMobile: false,
        renderRowDetail: () => "detail",
      };
      const chrome = useTableChrome<Row>(props);
      return useVirtualChromeBodyData(chrome, props);
    });
    expect(result.current.virtualization.measureElement).toBeUndefined();
    expect(result.current.virtualization.measureRowPair).toBeDefined();
  });
});

describe("useVirtualChromeBodyData with a grid of cards", () => {
  /** Sixty cards, three to a line with 12 px between lines: twenty lines. */
  const LINES = {
    getVirtualItems: () => [{ index: 1, start: 144, end: 276, key: "3:3" }],
    getTotalSize: () => 2868,
    itemSizeCache: new Map(),
    measureElement: vi.fn(),
    options: { scrollMargin: 0, gap: 12 },
  };

  beforeEach(() => {
    LINES.measureElement.mockClear();
    vi.mocked(useWindowVirtualizer).mockReturnValue(
      LINES as unknown as ReturnType<typeof useWindowVirtualizer>
    );
    vi.mocked(useVirtualizer).mockReturnValue(
      IDLE as unknown as ReturnType<typeof useVirtualizer>
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function renderCards() {
    const adapter = createMemoryAdapter("");
    return renderHook(
      () => {
        const source = useFrontendData<Row>({
          data: ROWS,
          columns: cols,
          urlAdapter: adapter,
          // Every row in the first load, so the list has its twenty lines.
          defaults: { limit: ROWS.length },
          paginationMode: "infinite",
        });
        const props = {
          source,
          columns: cols,
          rowKey: (r: Row) => r.id,
          virtualize: true as const,
          forceMobile: true,
        };
        const chrome = useTableChrome<Row>(props);
        return { chrome, body: useVirtualChromeBodyData(chrome, props) };
      },
      { wrapper: WithCards }
    );
  }

  /** Put a card list the browser drew three columns for inside the table. */
  function drawThreeColumns(chrome: TableChrome<Row>): void {
    const root = document.createElement("div");
    const list = document.createElement("ul");
    list.dataset.adapttablePart = "cards";
    root.append(list);
    const real = globalThis.getComputedStyle;
    vi.spyOn(globalThis, "getComputedStyle").mockImplementation((target) =>
      target === list
        ? ({
            display: "grid",
            gridTemplateColumns: "300px 300px 300px",
            rowGap: "12px",
            columnGap: "12px",
          } as CSSStyleDeclaration)
        : real(target)
    );
    (chrome.rootRef as { current: Element | null }).current = root;
  }

  /** The options the lines' virtualizer was last given. */
  const lineOptions = () =>
    vi.mocked(useWindowVirtualizer).mock.calls.at(-3)![0];

  it("counts one card to a line until the list has been read", () => {
    const { result } = renderCards();
    expect(lineOptions().count).toBe(ROWS.length);
    expect(result.current.body.virtualization.rows.map((r) => r.key)).toEqual([
      "1",
    ]);
  });

  it("windows the lines the grid draws and hands back the cards on them", () => {
    const { result, rerender } = renderCards();
    drawThreeColumns(result.current.chrome);
    rerender();

    const options = lineOptions();
    expect(options).toMatchObject({
      count: 20,
      gap: 12,
      indexAttribute: "data-card-line",
      // Eight extra cards either side are three extra lines.
      overscan: 3,
    });
    expect(options.getItemKey!(1)).toBe("3:3");
    const { virtualization } = result.current.body;
    expect(virtualization.enabled).toBe(true);
    expect(virtualization.rows.map((entry) => entry.key)).toEqual([
      "3",
      "4",
      "5",
    ]);
    expect(virtualization.rows.map((entry) => entry.index)).toEqual([3, 4, 5]);
    // One gap sits between a spacer and the line beside it.
    expect(virtualization.paddingTop).toBe(132);
    expect(virtualization.paddingBottom).toBe(2580);
  });

  it("measures a line by its first card only", () => {
    const { result, rerender } = renderCards();
    drawThreeColumns(result.current.chrome);
    rerender();
    const measure = result.current.body.virtualization.measureElement!;
    const first = document.createElement("li");
    first.dataset.index = "3";
    const second = document.createElement("li");
    second.dataset.index = "4";
    measure(first);
    measure(second);
    expect(first.getAttribute("data-card-line")).toBe("1");
    expect(LINES.measureElement).toHaveBeenCalledTimes(1);
    expect(LINES.measureElement).toHaveBeenCalledWith(first);
  });

  it("keeps the same measure callback while the lines stay as they are", () => {
    const { result, rerender } = renderCards();
    drawThreeColumns(result.current.chrome);
    rerender();
    const before = result.current.body.virtualization.measureElement;
    rerender();
    expect(result.current.body.virtualization.measureElement).toBe(before);
  });

  it("leaves a table's rows to the row virtualizer", () => {
    vi.mocked(useWindowVirtualizer).mockReturnValue(
      ACTIVE_WINDOW as unknown as ReturnType<typeof useWindowVirtualizer>
    );
    renderBody(undefined);
    expect(lineOptions()).toMatchObject({
      enabled: false,
      indexAttribute: "data-index",
    });
  });

  it("windows a grouped card list by its entries, headings included", () => {
    const groupCols: ColumnDef<Row>[] = [
      { key: "name" },
      { key: "team", accessor: () => "A" },
    ];
    vi.mocked(useWindowVirtualizer).mockReturnValue({
      getVirtualItems: () => [
        { index: 0, start: 0, end: 48, key: "group:A" },
        { index: 1, start: 48, end: 180, key: "1" },
      ],
      getTotalSize: () => 444,
      itemSizeCache: new Map(),
      measureElement: vi.fn(),
      options: { scrollMargin: 0 },
    } as unknown as ReturnType<typeof useWindowVirtualizer>);
    const adapter = createMemoryAdapter("");
    const { result } = renderLiveBody([testCards(), grouping("team")], () => {
      const source = useFrontendData<Row>({
        data: ROWS.slice(0, 3),
        columns: groupCols,
        urlAdapter: adapter,
        paginationMode: "infinite",
      });
      return {
        source,
        columns: groupCols,
        rowKey: (r: Row) => r.id,
        virtualize: true as const,
        forceMobile: true,
        groupBy: "team",
      };
    });
    // One heading and three cards: four lines at one card to a line.
    expect(lineOptions()).toMatchObject({
      count: 4,
      enabled: true,
      indexAttribute: "data-card-line",
    });
    expect(result.current.body.groupingEntries).toHaveLength(2);
    expect(result.current.body.virtualization.rows).toEqual([]);
    expect(result.current.body.virtualization.enabled).toBe(true);
  });
});

describe("useVirtualChromeBodyData with pinned rows", () => {
  beforeEach(() => {
    vi.mocked(useWindowVirtualizer).mockReturnValue(
      IDLE as unknown as ReturnType<typeof useWindowVirtualizer>
    );
    vi.mocked(useVirtualizer).mockReturnValue(
      IDLE as unknown as ReturnType<typeof useVirtualizer>
    );
  });

  it("keeps each windowed row's place in the dataset when rows are pinned", () => {
    // Pinning lifts a row out of its position, so the window index no longer
    // says where the row came from. Anything that counts — striping, the
    // announcer, a range export — needs the dataset index instead.
    vi.mocked(useWindowVirtualizer).mockReturnValue({
      getVirtualItems: () => [
        { index: 0, start: 0, end: 48, key: "7" },
        { index: 1, start: 48, end: 96, key: "3" },
      ],
      getTotalSize: () => 2880,
      itemSizeCache: new Map(),
      measureElement: vi.fn(),
      options: { scrollMargin: 0 },
    } as unknown as ReturnType<typeof useWindowVirtualizer>);

    const adapter = createMemoryAdapter("");
    const { result } = renderLiveBody(
      [rowPinning({ pinnedRowIds: { top: ["7"], bottom: [] } })],
      () => {
        const source = useFrontendData<Row>({
          data: ROWS,
          columns: cols,
          urlAdapter: adapter,
          paginationMode: "infinite",
        });
        return {
          source,
          columns: cols,
          rowKey: (r: Row) => r.id,
          virtualize: true as const,
        };
      }
    );

    expect(result.current.rowPinning).toBeDefined();
    const windowed = result.current.body.virtualization.rows;
    expect(windowed.length).toBeGreaterThan(0);
    // Each entry names where its row sits in the dataset, resolved from the
    // row's own key rather than its position in the window.
    for (const entry of windowed) {
      expect(entry.sourceIndex).toBe(ROWS.findIndex((r) => r.id === entry.key));
    }
  });

  it("keeps host-owned summary rows outside a virtualized window", () => {
    const totals = { id: "totals", name: "Team total" };
    const adapter = createMemoryAdapter("");
    const { result } = renderLiveBody(
      [pinnedSummaryRows({ top: [totals] }), grouping("name")],
      () => {
        const source = useFrontendData<Row>({
          data: ROWS,
          columns: cols,
          urlAdapter: adapter,
          paginationMode: "infinite",
        });
        return {
          ...applyTableFeatures({
            features: [pinnedSummaryRows({ top: [totals] }), grouping("name")],
            columns: cols,
            rowKey: (r: Row) => r.id,
            groupBy: "name",
            virtualize: true as const,
          }),
          source,
          columns: cols,
          rowKey: (r: Row) => r.id,
          groupBy: "name",
          virtualize: true as const,
        };
      }
    );
    expect(result.current.body.pinnedSummaryTop).toEqual([totals]);
    expect(
      result.current.body.virtualization.rows.every(
        (row) => row.key !== "totals"
      )
    ).toBe(true);
  });
});
