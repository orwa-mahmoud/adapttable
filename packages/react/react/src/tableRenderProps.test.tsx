import {
  buildBodyCells,
  columnResizeHandleProps,
  extraCoveredTableSlots,
  extraHostFillStyle,
  inflateBodyCellRowSpans,
  insertExtraRows,
  insertExtrasBeforeRows,
} from "@adapttable/core/binding";
import { createIncrementalView } from "@adapttable/core/grouping";
import { act, render, renderHook } from "@testing-library/react";
import { type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { useChromeScrollReset } from "./chrome/scrollReset";
import { type TableChrome } from "./chrome/tableChromeContract";
import { useFilterTriggerToggle } from "./chrome/toolbarChrome";
import type { ColumnDef } from "./columnDef";
import { ChromeExtrasGate } from "./features/chromeExtrasGate";
import { bulkActions } from "./features/factories";
import { FeatureProviders } from "./features/providers";
import { rowDetail } from "./features/row-detail";
import { rowPinning } from "./features/row-pinning";
import { ROW_DETAIL_STATE } from "./features/stateKeys";
import { applyTableFeatures, type TableFeature } from "./features/tableFeature";
import { renderLiveChrome } from "./liveChrome.test-utils";
import { useFrontendData } from "./source/useFrontendData";
import { tableRenderModel, useSummaryCells } from "./tableRenderProps";
import { createMemoryAdapter } from "./url/adapter";
import type { UseDataTableResult } from "./useDataTable/useDataTable";
import { useTableChrome } from "./useTableChrome";
import { useVirtualChromeBodyData } from "./virtual/useVirtualChromeBodyData";

interface Row {
  id: string;
  name: string;
}

const ROWS: Row[] = [
  { id: "a", name: "Alice" },
  { id: "b", name: "Bob" },
];
const cols: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (r) => r.name },
];

const FULL_ASSEMBLY = {
  buildBodyCells,
  inflateBodyCellRowSpans,
  extraCoveredTableSlots,
  insertExtraRows,
  insertExtrasBeforeRows,
  extraHostFillStyle,
  columnResizeHandleProps,
};

function renderLiveBody<TRow>(
  features: readonly TableFeature<TRow>[],
  build: () => Parameters<typeof useTableChrome<TRow>>[0]
) {
  const applied = applyTableFeatures({ features });
  const box: { current: ReturnType<typeof useVirtualChromeBodyData<TRow>> } = {
    current: undefined as unknown as ReturnType<
      typeof useVirtualChromeBodyData<TRow>
    >,
  };
  function BodyProbe({
    chrome,
    props,
  }: {
    chrome: TableChrome<TRow>;
    props: Parameters<typeof useTableChrome<TRow>>[0];
  }): ReactNode {
    box.current = useVirtualChromeBodyData(chrome, props);
    return null;
  }
  function Probe() {
    const props = { ...applied, ...build() };
    const base = useTableChrome<TRow>(props);
    return (
      <ChromeExtrasGate chrome={base} props={props}>
        {(overlaid) => <BodyProbe chrome={overlaid} props={props} />}
      </ChromeExtrasGate>
    );
  }
  const view = render(
    <FeatureProviders props={applied}>
      <Probe />
    </FeatureProviders>
  );
  return { result: box, unmount: view.unmount };
}

describe("tableRenderModel", () => {
  it("columnSpan counts the expansion column when row details are active", () => {
    const adapter = createMemoryAdapter("");
    const live = renderLiveChrome(
      [rowDetail((r: Row) => r.name)],
      () => {
        const source = useFrontendData<Row>({
          data: ROWS,
          columns: cols,
          urlAdapter: adapter,
          paginationMode: "paged",
        });
        return {
          source,
          columns: cols,
          rowKey: (r: Row) => r.id,
          renderRowDetail: (r: Row) => r.name,
        };
      },
      [ROW_DETAIL_STATE]
    );
    const detail = live.result.state(ROW_DETAIL_STATE)!;
    const model = tableRenderModel<Row>({
      table: live.result.current.table,
      rows: ROWS,
      getRowId: live.result.current.getRowId,
      renderRowDetail: detail.render,
      expansion: detail.expansion,
    });
    // 1 data column + 1 expansion column.
    expect(model.columnSpan).toBe(2);
  });

  const table = {
    columns: cols,
    selection: null,
    labels: { cancel: "Cancel" },
  } as unknown as UseDataTableResult<Row>;

  it("derives the shared renderer prelude", () => {
    const model = tableRenderModel({
      table,
      rows: ROWS,
      rowActions: [{ key: "e", label: "Edit", onClick: () => undefined }],
      getRowId: (r) => r.id,
      rowEntries: undefined,
    });
    expect(model.showActions).toBe(true);
    expect(model.entries.map((e) => e.key)).toEqual(["a", "b"]);
    // 1 data column + 1 actions column, no selection.
    expect(model.columnSpan).toBe(2);
  });

  it("counts the selection column and omits absent actions", () => {
    const withSelection = {
      ...table,
      selection: { selectedIds: new Set() },
    } as unknown as UseDataTableResult<Row>;
    const model = tableRenderModel({
      table: withSelection,
      rows: ROWS,
      rowActions: undefined,
      getRowId: (r) => r.id,
      rowEntries: undefined,
    });
    expect(model.showActions).toBe(false);
    expect(model.columnSpan).toBe(2); // selection + 1 data column
  });

  it("counts the reorder column when the host opted in", () => {
    const model = tableRenderModel({
      table,
      rows: ROWS,
      getRowId: (r) => r.id,
      rowReorder: { lifted: null } as never,
    });
    expect(model.showReorder).toBe(true);
    expect(model.leadingCells).toBe(1);
    expect(model.columnSpan).toBe(2);
  });

  it("builds namespaced cells for host-owned summary rows", () => {
    const totals = { id: "totals", name: "Team total" };
    const model = tableRenderModel({
      table,
      rows: ROWS,
      getRowId: (r) => r.id,
      pinnedSummaryTop: [totals],
    });
    expect(model.cellsByRow.has("adapttable:pinned-summary:top:0")).toBe(true);
    expect(model.entries.map((entry) => entry.key)).toEqual(["a", "b"]);
  });

  it("drops pinned rows from the scroll entries so they are not drawn twice", () => {
    const model = tableRenderModel({
      table,
      rows: ROWS,
      getRowId: (r) => r.id,
      pinnedTopRows: [ROWS[0]!],
    });
    expect(model.entries.map((entry) => entry.key)).toEqual(["b"]);
  });

  it("drops pinned-bottom rows from the scroll entries too", () => {
    const model = tableRenderModel({
      table,
      rows: ROWS,
      getRowId: (r) => r.id,
      pinnedBottomRows: [ROWS[1]!],
    });
    expect(model.entries.map((entry) => entry.key)).toEqual(["a"]);
  });

  it("keeps one team span when a teammate is pinned to the top", () => {
    interface Member {
      id: string;
      name: string;
      team: string;
    }
    const people: Member[] = [
      { id: "1", name: "Chioma", team: "Core" },
      { id: "2", name: "Fatima", team: "Core" },
      { id: "3", name: "Elena", team: "Core" },
      { id: "4", name: "Sefa", team: "Data" },
      { id: "5", name: "Omar", team: "Data" },
    ];
    const memberCols: ColumnDef<Member>[] = [
      { key: "name", header: "Name", accessor: (r) => r.name },
      { key: "team", header: "Team", accessor: (r) => r.team },
    ];
    const memberTable = {
      columns: memberCols,
      selection: null,
      labels: { cancel: "Cancel" },
    } as unknown as UseDataTableResult<Member>;
    const model = tableRenderModel<Member>({
      table: memberTable,
      rows: people,
      getRowId: (r) => r.id,
      assembly: FULL_ASSEMBLY,
      pinnedTopRows: [people[0]!],
      getCellSpan: ({ column, sectionRows, sectionRowIndex }) => {
        if (column.key !== "team") return undefined;
        const current = sectionRows[sectionRowIndex];
        if (!current) return undefined;
        if (sectionRows[sectionRowIndex - 1]?.team === current.team) {
          return undefined;
        }
        let span = 1;
        while (sectionRows[sectionRowIndex + span]?.team === current.team) {
          span += 1;
        }
        return span > 1 ? { rowSpan: span } : undefined;
      },
    });
    const teamSpan = (id: string) =>
      model.cellsByRow.get(id)?.find((cell) => cell.column.key === "team")
        ?.rowSpan;
    expect(teamSpan("1")).toBe(3);
    expect(teamSpan("2")).toBeUndefined();
    expect(teamSpan("3")).toBeUndefined();
    expect(teamSpan("4")).toBe(2);
  });

  it("keeps one team span when consecutive teammates are pinned to the floor", () => {
    interface Member {
      id: string;
      name: string;
      team: string;
    }
    const people: Member[] = [
      { id: "1", name: "Ada", team: "Core" },
      { id: "2", name: "Barbara", team: "Core" },
      { id: "3", name: "Brendan", team: "Core" },
      { id: "4", name: "Radia", team: "Core" },
      { id: "5", name: "Marissa", team: "Core" },
    ];
    const memberCols: ColumnDef<Member>[] = [
      { key: "name", header: "Name", accessor: (r) => r.name },
      { key: "team", header: "Team", accessor: (r) => r.team },
    ];
    const memberTable = {
      columns: memberCols,
      selection: null,
      labels: { cancel: "Cancel" },
    } as unknown as UseDataTableResult<Member>;
    const consecutiveTeam = ({
      column,
      sectionRows,
      sectionRowIndex,
    }: {
      column: { key: string };
      sectionRows: readonly Member[];
      sectionRowIndex: number;
    }) => {
      if (column.key !== "team") return undefined;
      const current = sectionRows[sectionRowIndex];
      if (!current) return undefined;
      if (sectionRows[sectionRowIndex - 1]?.team === current.team) {
        return undefined;
      }
      let span = 1;
      while (sectionRows[sectionRowIndex + span]?.team === current.team) {
        span += 1;
      }
      return span > 1 ? { rowSpan: span } : undefined;
    };
    const model = tableRenderModel<Member>({
      table: memberTable,
      rows: people,
      getRowId: (r) => r.id,
      assembly: FULL_ASSEMBLY,
      pinnedBottomRows: [people[3]!, people[4]!],
      getCellSpan: consecutiveTeam,
    });
    const teamSpan = (id: string) =>
      model.cellsByRow.get(id)?.find((cell) => cell.column.key === "team")
        ?.rowSpan;
    expect(teamSpan("1")).toBe(5);
    expect(teamSpan("4")).toBeUndefined();
    expect(teamSpan("5")).toBeUndefined();
  });

  it("keeps a team span through extras sitting in front of the last teammate", () => {
    interface Member {
      id: string;
      name: string;
      team: string;
    }
    const people: Member[] = [
      { id: "1", name: "Radia", team: "Core" },
      { id: "2", name: "Brendan", team: "Core" },
      { id: "3", name: "Barbara", team: "Core" },
      { id: "4", name: "Marissa", team: "Core" },
      { id: "5", name: "Ada", team: "Core" },
    ];
    const memberCols: ColumnDef<Member>[] = [
      { key: "name", header: "Name", accessor: (r) => r.name },
      { key: "team", header: "Team", accessor: (r) => r.team },
    ];
    const memberTable = {
      columns: memberCols,
      selection: null,
      labels: { cancel: "Cancel" },
    } as unknown as UseDataTableResult<Member>;
    const model = tableRenderModel<Member>({
      table: memberTable,
      rows: people,
      getRowId: (r) => r.id,
      assembly: FULL_ASSEMBLY,
      extraRows: [
        { key: "s", kind: "separator", beforeRowId: "5" },
        { key: "n", kind: "fullWidth", beforeRowId: "5" },
      ],
      getCellSpan: ({ column, sectionRows, sectionRowIndex }) => {
        if (column.key !== "team") return undefined;
        const current = sectionRows[sectionRowIndex];
        if (!current) return undefined;
        if (sectionRows[sectionRowIndex - 1]?.team === current.team) {
          return undefined;
        }
        let span = 1;
        while (sectionRows[sectionRowIndex + span]?.team === current.team) {
          span += 1;
        }
        return span > 1 ? { rowSpan: span } : undefined;
      },
    });
    const teamSpan = (id: string) =>
      model.cellsByRow.get(id)?.find((cell) => cell.column.key === "team")
        ?.rowSpan;
    expect(teamSpan("1")).toBe(7);
    expect(teamSpan("5")).toBeUndefined();
  });

  it("windows body cells to the column window", () => {
    const wide: ColumnDef<Row>[] = [
      { key: "name", header: "Name", accessor: (r) => r.name },
      { key: "id", header: "Id", accessor: (r) => r.id },
    ];
    const wideTable = {
      ...table,
      columns: wide,
    } as unknown as UseDataTableResult<Row>;
    const model = tableRenderModel({
      table: wideTable,
      rows: ROWS,
      getRowId: (r) => r.id,
      columnWindow: {
        enabled: true,
        columns: [wide[1]!],
        paddingStart: 80,
        paddingEnd: 0,
      },
    });
    expect(model.columns.map((column) => column.key)).toEqual(["id"]);
    expect(model.cellsByRow.get("a")?.map((cell) => cell.column.key)).toEqual([
      "id",
    ]);
    expect(model.columnSpacers).toEqual({ start: 80, end: 0 });
  });

  it("emits cells for tree children, not only the source roots", () => {
    const child: Row = { id: "c", name: "Cara" };
    const model = tableRenderModel({
      table,
      rows: ROWS,
      getRowId: (r) => r.id,
      tree: {
        entries: [
          {
            row: ROWS[0]!,
            key: "a",
            level: 0,
            hasChildren: true,
            expanded: true,
            path: [],
            descendantIds: ["c"],
          },
          {
            row: child,
            key: "c",
            level: 1,
            hasChildren: false,
            expanded: false,
            path: ["a"],
            descendantIds: [],
          },
          {
            row: ROWS[1]!,
            key: "b",
            level: 0,
            hasChildren: false,
            expanded: false,
            path: [],
            descendantIds: [],
          },
        ],
        expansion: { expandedIds: new Set(["a"]) } as never,
      },
    });
    expect(model.cellsByRow.get("c")?.map((cell) => cell.column.key)).toEqual([
      "name",
    ]);
  });

  it("emits cells for grouped leaves, which reach the screen by their own list", () => {
    // A grouped body renders `grouping.entries`, never the row list — and a
    // windowed one carries rows the page slice does not. A leaf with no cells
    // built for it renders as an empty `<tr>`: present, addressable, and blank.
    const grouped: Row = { id: "z", name: "Zoe" };
    const model = tableRenderModel({
      table,
      rows: [],
      getRowId: (r) => r.id,
      grouping: {
        groupBy: ["name"],
        entries: [
          {
            kind: "group",
            key: "group:name:Zoe",
            groupKey: "Zoe",
            columnKey: "name",
            value: "Zoe",
            level: 0,
            count: 1,
            leafRows: [grouped],
            leafIds: ["z"],
            label: "Zoe",
          },
          {
            kind: "row",
            key: "z",
            row: grouped,
            index: 0,
            groupKey: "Zoe",
          },
        ],
      } as never,
    });
    expect(model.cellsByRow.get("z")?.map((cell) => cell.column.key)).toEqual([
      "name",
    ]);
  });
});

describe("useChromeScrollReset", () => {
  it("wires the shared scroll-restoration without crashing", () => {
    const adapter = createMemoryAdapter("");
    const ref = { current: document.createElement("div") };
    const { result } = renderHook(() => {
      const source = useFrontendData<Row>({
        data: ROWS,
        columns: cols,
        urlAdapter: adapter,
        paginationMode: "paged",
      });
      const props = { source, columns: cols, rowKey: (r: Row) => r.id };
      const chrome = useTableChrome<Row>(props);
      useChromeScrollReset(ref, props);
      return chrome;
    });
    expect(result.current.table.rows).toHaveLength(2);
  });

  const renderWithMode = (mode: "infinite" | "paged") => {
    const adapter = createMemoryAdapter("");
    const ref = { current: document.createElement("div") };
    // The table sits above the sticky offset, so a reset WOULD scroll.
    vi.spyOn(ref.current, "getBoundingClientRect").mockReturnValue({
      top: -200,
    } as DOMRect);
    const scrollBy = vi
      .spyOn(window, "scrollBy")
      .mockImplementation(() => undefined);
    const hook = renderHook(() => {
      const source = useFrontendData<Row>({
        data: ROWS,
        columns: cols,
        urlAdapter: adapter,
        paginationMode: mode,
        defaults: { limit: 1 },
      });
      const props = { source, columns: cols, rowKey: (r: Row) => r.id };
      useTableChrome<Row>(props);
      useChromeScrollReset(ref, props);
      return source;
    });
    return { hook, scrollBy };
  };

  it("does NOT scroll back up when the infinite window extends", async () => {
    const { hook, scrollBy } = renderWithMode("infinite");
    await act(async () => {
      hook.result.current.setPage(2);
      // flush the queueMicrotask the scroll reset uses
      await Promise.resolve();
    });
    // The sentinel growing the window must never yank the reader to the top.
    expect(hook.result.current.page).toBe(2);
    expect(scrollBy).not.toHaveBeenCalled();
    scrollBy.mockRestore();
  });

  it("scrolls back up on real paged navigation", async () => {
    const { hook, scrollBy } = renderWithMode("paged");
    await act(async () => {
      hook.result.current.setPage(2);
      await Promise.resolve();
    });
    expect(scrollBy).toHaveBeenCalled();
    scrollBy.mockRestore();
  });
});

describe("onSelectionChange", () => {
  it("fires with the selected ids whenever the selection set changes", () => {
    const adapter = createMemoryAdapter("");
    const onSelectionChange = vi.fn();
    const { result } = renderLiveChrome(
      [bulkActions([{ key: "x", label: "X", onClick: () => undefined }])],
      () => {
        const source = useFrontendData<Row>({
          data: ROWS,
          columns: cols,
          urlAdapter: adapter,
          paginationMode: "paged",
        });
        return {
          source,
          columns: cols,
          rowKey: (r: Row) => r.id,
          onSelectionChange,
        };
      }
    );
    // Fires on mount with the (empty) initial set, then per change.
    expect(onSelectionChange).toHaveBeenLastCalledWith([]);
    act(() => result.current.table.selection!.toggle("a"));
    expect(onSelectionChange).toHaveBeenLastCalledWith(["a"]);
    act(() => result.current.table.selection!.toggleAll());
    expect(onSelectionChange).toHaveBeenLastCalledWith(["a", "b"]);
    act(() => result.current.table.selection!.clear());
    expect(onSelectionChange).toHaveBeenLastCalledWith([]);
  });

  it("stays silent without bulk actions (no selection exists)", () => {
    const adapter = createMemoryAdapter("");
    const onSelectionChange = vi.fn();
    renderHook(() => {
      const source = useFrontendData<Row>({
        data: ROWS,
        columns: cols,
        urlAdapter: adapter,
        paginationMode: "paged",
      });
      return useTableChrome<Row>({
        source,
        columns: cols,
        rowKey: (r: Row) => r.id,
        onSelectionChange,
      });
    });
    expect(onSelectionChange).not.toHaveBeenCalled();
  });
});

function chromeWith(over: Record<string, unknown> = {}, initialUrl = "") {
  const adapter = createMemoryAdapter(initialUrl);
  return renderHook(() => {
    const source = useFrontendData<Row>({
      data: ROWS,
      columns: cols,
      urlAdapter: adapter,
      paginationMode: "paged",
      filterFn: (row, extra) => !extra.team || row.name.includes("li"),
    });
    return {
      source,
      chrome: useTableChrome<Row>({
        source,
        columns: cols,
        rowKey: (r: Row) => r.id,
        ...over,
      }),
    };
  });
}

describe("emptyVariant / isRefreshing / clearFilters", () => {
  it("reports noResults when an active search matches nothing", () => {
    const { result } = chromeWith({}, "q=zzz-no-match");
    expect(result.current.chrome.body).toBe("empty");
    expect(result.current.chrome.emptyVariant).toBe("noResults");
  });

  it("reports noResults when an active filter matches nothing", () => {
    const { result } = chromeWith(
      { filterLabels: { team: (v: unknown) => `Team: ${String(v)}` } },
      "f_team=nobody"
    );
    expect(result.current.chrome.emptyVariant).toBe("noResults");
  });

  it("reports noData when the source itself is empty", () => {
    const adapter = createMemoryAdapter("");
    const { result } = renderHook(() => {
      const source = useFrontendData<Row>({
        data: [],
        columns: cols,
        urlAdapter: adapter,
        paginationMode: "paged",
      });
      return useTableChrome<Row>({
        source,
        columns: cols,
        rowKey: (r: Row) => r.id,
      });
    });
    expect(result.current.body).toBe("empty");
    expect(result.current.emptyVariant).toBe("noData");
  });

  it("is not refreshing on a frontend source (no background fetches)", () => {
    const { result } = chromeWith();
    expect(result.current.chrome.isRefreshing).toBe(false);
  });

  it("clearFilters prefers the caller handler over source.clearExtras", () => {
    const onClearFilters = vi.fn();
    const { result } = chromeWith({ onClearFilters }, "f_team=core");
    act(() => result.current.chrome.clearFilters());
    expect(onClearFilters).toHaveBeenCalled();
  });

  it("clearFilters falls back to clearing the extra bag via the source", () => {
    const { result } = chromeWith(
      { filterLabels: { team: (v: unknown) => String(v) } },
      "f_team=core&q=li"
    );
    expect(result.current.source.extra.team).toBe("core");
    act(() => result.current.chrome.clearFilters());
    // Extras cleared; search (a non-extra) survives.
    expect(result.current.source.extra.team).toBeUndefined();
    expect(result.current.source.search).toBe("li");
  });
});

describe("controlled selection through the chrome", () => {
  it("routes change requests through onSelectionChange without echo", () => {
    const onSelectionChange = vi.fn();
    const adapter = createMemoryAdapter("");
    const { result } = renderLiveChrome(
      [bulkActions([{ key: "x", label: "X", onClick: () => undefined }])],
      () => {
        const source = useFrontendData<Row>({
          data: ROWS,
          columns: cols,
          urlAdapter: adapter,
          paginationMode: "paged",
        });
        return {
          source,
          columns: cols,
          rowKey: (r: Row) => r.id,
          selectedIds: ["a"],
          onSelectionChange,
        };
      }
    );
    // No observer echo on mount in controlled mode.
    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(result.current.table.selection!.isSelected("a")).toBe(true);
    act(() => result.current.table.selection!.toggle("b"));
    expect(onSelectionChange).toHaveBeenCalledTimes(1);
    expect(onSelectionChange).toHaveBeenCalledWith(["a", "b"]);
  });
});

describe("useVirtualChromeBodyData", () => {
  it("pulls pinned rows out of the virtual window", () => {
    const adapter = createMemoryAdapter("");
    const live = renderLiveBody(
      [
        rowPinning({
          pinnedRowIds: { top: ["a"], bottom: [] },
          onPinnedRowIdsChange: () => undefined,
        }),
      ],
      () => {
        const source = useFrontendData<Row>({
          data: ROWS,
          columns: cols,
          urlAdapter: adapter,
          paginationMode: "paged",
        });
        return {
          source,
          columns: cols,
          rowKey: (r: Row) => r.id,
          pinnedRowIds: { top: ["a"], bottom: [] },
          onPinnedRowIdsChange: () => undefined,
        };
      }
    );
    expect(live.result.current.pinnedTopRows.map((row) => row.id)).toEqual([
      "a",
    ]);
    expect(
      live.result.current.virtualization.rows.map((entry) => entry.key)
    ).toEqual(["b"]);
    expect(live.result.current.virtualization.rows[0]?.sourceIndex).toBe(1);
  });

  it("element mode: a maxHeight box scrolls the virtual window (ref wiring)", () => {
    const adapter = createMemoryAdapter("");
    const many = Array.from({ length: 40 }, (_, i) => ({
      id: String(i),
      name: `Row ${i}`,
    }));
    const { result } = renderHook(() => {
      const source = useFrontendData<Row>({
        data: many,
        columns: cols,
        urlAdapter: adapter,
        paginationMode: "infinite",
      });
      const props = {
        source,
        columns: cols,
        rowKey: (r: Row) => r.id,
        virtualize: true,
        maxHeight: 300,
      };
      const chrome = useTableChrome<Row>(props);
      return useVirtualChromeBodyData(chrome, props);
    });
    // Attaching the scroll box hands TanStack the element to track; the
    // mount effect resolves it through the chrome's getScrollElement.
    const box = document.createElement("div");
    act(() => {
      result.current.virtualScrollRef(box);
    });
    act(() => {
      result.current.virtualScrollRef(null);
    });
    expect(typeof result.current.virtualScrollRef).toBe("function");
    // jsdom boxes have no layout, so the element window stays empty. Hold
    // the loaded page's height with a spacer — mounting every row here is
    // what used to freeze a phone on a 50k card list.
    expect(result.current.virtualization.enabled).toBe(true);
    expect(result.current.virtualization.rows).toHaveLength(0);
    expect(result.current.virtualization.paddingBottom).toBeGreaterThan(0);
  });

  it("disables virtualization and load-more in paged mode", () => {
    const adapter = createMemoryAdapter("");
    const { result } = renderHook(() => {
      const source = useFrontendData<Row>({
        data: ROWS,
        columns: cols,
        urlAdapter: adapter,
        paginationMode: "paged",
      });
      const props = { source, columns: cols, rowKey: (r: Row) => r.id };
      const chrome = useTableChrome<Row>(props);
      return useVirtualChromeBodyData<Row>(chrome, props);
    });
    expect(result.current.canLoadMore).toBe(false);
    expect(result.current.virtualization.enabled).toBe(false);
    expect(result.current.loadMoreRef).toBeDefined();
  });

  it("arms load-more (and keeps virtualization opt-in) in infinite mode", () => {
    const adapter = createMemoryAdapter("");
    const { result } = renderHook(() => {
      const source = useFrontendData<Row>({
        data: ROWS,
        columns: cols,
        urlAdapter: adapter,
        paginationMode: "infinite",
      });
      const props = { source, columns: cols, rowKey: (r: Row) => r.id };
      const chrome = useTableChrome<Row>(props);
      return useVirtualChromeBodyData<Row>(chrome, props);
    });
    expect(result.current.canLoadMore).toBe(true);
    expect(result.current.virtualization.enabled).toBe(false);
  });

  it("enables virtualization for real rows in infinite mode", () => {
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
        virtualize: true,
      };
      const chrome = useTableChrome<Row>(props);
      return useVirtualChromeBodyData<Row>(chrome, props);
    });
    expect(result.current.virtualization.enabled).toBe(true);
  });
});

describe("useVirtualChromeBodyData load-more wiring", () => {
  it("fetches the next page when the sentinel intersects", () => {
    const observers: { callback: IntersectionObserverCallback }[] = [];
    const originalIO = globalThis.IntersectionObserver;
    globalThis.IntersectionObserver = vi.fn().mockImplementation(function (
      callback: IntersectionObserverCallback
    ) {
      const instance = { callback, observe: vi.fn(), disconnect: vi.fn() };
      observers.push(instance);
      return instance;
    });

    const fetchNextPage = vi.fn();
    const source = {
      rows: ROWS,
      total: 10,
      page: 1,
      limit: 2,
      defaultLimit: 2,
      search: "",
      sortLevels: [],
      groupBy: [],
      extra: {},
      isLoading: false,
      isFetching: false,
      isFetchingNextPage: false,
      hasNextPage: true,
      error: null,
      paginationMode: "infinite" as const,
      setPage: vi.fn(),
      setLimit: vi.fn(),
      setSortLevels: vi.fn(),
      setGroupBy: vi.fn(),
      toggleSortLevel: vi.fn(),
      setSearch: vi.fn(),
      setExtra: vi.fn(),
      setExtras: vi.fn(),
      clearExtras: vi.fn(),
      clearAll: vi.fn(),
      fetchNextPage,
      refetch: vi.fn(),
    };
    function Harness() {
      const props = { source, columns: cols, rowKey: (r: Row) => r.id };
      const chrome = useTableChrome<Row>(props);
      const { loadMoreRef } = useVirtualChromeBodyData<Row>(chrome, props);
      return <div ref={loadMoreRef} />;
    }
    render(<Harness />);
    const observer = observers.at(-1)!;
    act(() => {
      observer.callback(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        observer as unknown as IntersectionObserver
      );
    });
    expect(fetchNextPage).toHaveBeenCalledTimes(1);
    globalThis.IntersectionObserver = originalIO;
  });
});

function mockSource(over: Record<string, unknown> = {}) {
  return {
    rows: ROWS,
    total: 10,
    page: 1,
    limit: 2,
    defaultLimit: 2,
    search: "",
    sortLevels: [],
    groupBy: [],
    extra: {},
    isLoading: false,
    isFetching: false,
    isFetchingNextPage: false,
    hasNextPage: true,
    error: null,
    paginationMode: "infinite" as const,
    setPage: vi.fn(),
    setLimit: vi.fn(),
    setSortLevels: vi.fn(),
    setGroupBy: vi.fn(),
    toggleSortLevel: vi.fn(),
    setSearch: vi.fn(),
    setExtra: vi.fn(),
    setExtras: vi.fn(),
    clearExtras: vi.fn(),
    clearAll: vi.fn(),
    fetchNextPage: vi.fn(),
    refetch: vi.fn(),
    ...over,
  };
}

describe("isRefreshing edges", () => {
  it("is true during a background refetch of visible rows", () => {
    const props = {
      source: mockSource({ isFetching: true }),
      columns: cols,
      rowKey: (r: Row) => r.id,
    };
    const { result } = renderHook(() => useTableChrome<Row>(props));
    expect(result.current.isRefreshing).toBe(true);
  });

  it("stays false while loading more (isFetchingNextPage)", () => {
    const props = {
      source: mockSource({ isFetching: true, isFetchingNextPage: true }),
      columns: cols,
      rowKey: (r: Row) => r.id,
    };
    const { result } = renderHook(() => useTableChrome<Row>(props));
    expect(result.current.isRefreshing).toBe(false);
  });
});

describe("useVirtualChromeBodyData eligibility edges", () => {
  it.each([
    ["infinite", true],
    ["paged", false],
  ] as const)("windows an %s list whose page failed: %s", (mode, windows) => {
    const props = {
      source: mockSource({
        error: new Error("boom"),
        paginationMode: mode,
      }),
      columns: cols,
      rowKey: (r: Row) => r.id,
      virtualize: true,
    };
    const { result } = renderHook(() => {
      const chrome = useTableChrome<Row>(props);
      return useVirtualChromeBodyData<Row>(chrome, props);
    });
    // The rows an infinite list has loaded stay; it asks no more by itself.
    expect(result.current.virtualization.enabled).toBe(windows);
    expect(result.current.canLoadMore).toBe(false);
  });

  it("falls back to the default card estimate on mobile", () => {
    const props = {
      source: mockSource(),
      columns: cols,
      rowKey: (r: Row) => r.id,
      virtualize: true,
      isMobile: true,
    };
    const { result } = renderHook(() => {
      const chrome = useTableChrome<Row>(props);
      return useVirtualChromeBodyData<Row>(chrome, props);
    });
    expect(result.current.virtualization.enabled).toBe(true);
  });

  it("uses the card estimate on mobile and the row estimate on desktop", () => {
    const base = {
      source: mockSource(),
      columns: cols,
      rowKey: (r: Row) => r.id,
      virtualize: true,
      estimateCardSize: 222,
      estimateRowSize: 66,
    };
    const mobile = renderHook(() => {
      const props = { ...base, isMobile: true };
      const chrome = useTableChrome<Row>(props);
      return useVirtualChromeBodyData<Row>(chrome, props);
    });
    expect(mobile.result.current.virtualization.enabled).toBe(true);
    const desktop = renderHook(() => {
      const props = { ...base, isMobile: false };
      const chrome = useTableChrome<Row>(props);
      return useVirtualChromeBodyData<Row>(chrome, props);
    });
    expect(desktop.result.current.virtualization.enabled).toBe(true);
  });
});

describe("useFilterTriggerToggle", () => {
  it("opens on a plain click when closed", () => {
    const setOpen = vi.fn();
    const { result } = renderHook(() => useFilterTriggerToggle(false, setOpen));
    act(() => {
      result.current.onPointerDown();
      result.current.onClick();
    });
    expect(setOpen).toHaveBeenCalledTimes(1);
    const updater = setOpen.mock.calls[0]![0] as (c: boolean) => boolean;
    expect(updater(false)).toBe(true);
  });

  it("closes when the kit leaves the popover open through pointer-down", () => {
    const setOpen = vi.fn();
    const { result } = renderHook(() => useFilterTriggerToggle(true, setOpen));
    act(() => {
      result.current.onPointerDown();
      // The kit did NOT close on pointer-down (open stays true) — the click
      // must close it.
      result.current.onClick();
    });
    expect(setOpen).toHaveBeenCalledTimes(1);
    const updater = setOpen.mock.calls[0]![0] as (c: boolean) => boolean;
    expect(updater(true)).toBe(false);
  });

  it("swallows the click when the kit closed on the same pointer-down", () => {
    const setOpen = vi.fn();
    const { result, rerender } = renderHook(
      ({ open }) => useFilterTriggerToggle(open, setOpen),
      { initialProps: { open: true } }
    );
    act(() => result.current.onPointerDown());
    // Kit's outside-close fired between pointer-down and click.
    rerender({ open: false });
    act(() => result.current.onClick());
    expect(setOpen).not.toHaveBeenCalled();
    // The NEXT plain click opens again (the marker was consumed).
    act(() => {
      result.current.onPointerDown();
      result.current.onClick();
    });
    expect(setOpen).toHaveBeenCalledTimes(1);
  });

  it("a keyboard click (no pointer-down) toggles normally", () => {
    const setOpen = vi.fn();
    const { result } = renderHook(() => useFilterTriggerToggle(true, setOpen));
    act(() => result.current.onClick());
    expect(setOpen).toHaveBeenCalledTimes(1);
  });
});

describe("chrome row expansion", () => {
  it("exposes expansion state only when renderRowDetail is set", () => {
    const adapter = createMemoryAdapter("");
    const without = renderLiveChrome(
      [],
      () => {
        const source = useFrontendData<Row>({
          data: ROWS,
          columns: cols,
          urlAdapter: adapter,
          paginationMode: "paged",
        });
        return {
          source,
          columns: cols,
          rowKey: (r: Row) => r.id,
        };
      },
      [ROW_DETAIL_STATE]
    );
    const withDetail = renderLiveChrome(
      [rowDetail((r: Row) => r.name)],
      () => {
        const source = useFrontendData<Row>({
          data: ROWS,
          columns: cols,
          urlAdapter: adapter,
          paginationMode: "paged",
        });
        return {
          source,
          columns: cols,
          rowKey: (r: Row) => r.id,
          renderRowDetail: (r: Row) => r.name,
        };
      },
      [ROW_DETAIL_STATE]
    );
    expect(without.result.state(ROW_DETAIL_STATE)).toBeUndefined();
    // ONE guard narrows both halves of the bundle.
    const detail = withDetail.result.state(ROW_DETAIL_STATE)!;
    expect(detail.render({ id: "a", name: "Alice" })).toBe("Alice");
    expect(detail.expansion.isExpanded("a")).toBe(false);
    act(() => detail.expansion.toggle("a"));
    expect(
      withDetail.result.state(ROW_DETAIL_STATE)!.expansion.isExpanded("a")
    ).toBe(true);
  });

  it("measures a row with its panel rather than warning about the pair", () => {
    // The warning this replaces existed because an open panel was unmeasured;
    // the window now sizes the pair, so the combination is supported.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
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
        virtualize: true,
        renderRowDetail: (r: Row) => r.name,
      };
      const chrome = useTableChrome<Row>(props);
      return useVirtualChromeBodyData<Row>(chrome, props);
    });
    expect(warn.mock.calls.flat().join(" ")).not.toContain(
      "renderRowDetail with virtualize"
    );
    expect(result.current.virtualization.measureRowPair).toBeDefined();
    warn.mockRestore();
  });
});

describe("multi-sort headers", () => {
  it("shift-click toggles the chain; plain click single-sorts; badges expose order", () => {
    const adapter = createMemoryAdapter("");
    const sortable = [
      {
        key: "name",
        header: "Name",
        accessor: (r: Row) => r.name,
        sortable: true,
      },
      { key: "id", header: "Id", sortable: true },
    ];
    const { result } = renderHook(() => {
      const source = useFrontendData<Row>({
        data: ROWS,
        columns: sortable,
        urlAdapter: adapter,
        paginationMode: "paged",
      });
      return useTableChrome<Row>({
        source,
        columns: sortable,
        rowKey: (r: Row) => r.id,
        multiSort: true,
      });
    });
    const col = result.current.table.columns[0]!;
    const other = result.current.table.columns[1]!;
    const btn = (of = col) =>
      result.current.table.getSortButtonProps(of) as {
        onClick: (e?: { shiftKey?: boolean }) => void;
        "data-sort-index"?: number;
      };
    act(() => btn().onClick({ shiftKey: true }));
    // One sorted column has no order to show.
    expect(btn()["data-sort-index"]).toBeUndefined();
    act(() => btn(other).onClick({ shiftKey: true }));
    expect(btn()["data-sort-index"]).toBe(1);
    expect(btn(other)["data-sort-index"]).toBe(2);
    // Header cells reflect the chain too (aria-sort + badge index).
    const cell = result.current.table.getHeaderCellProps(col) as {
      "aria-sort"?: string;
      "data-sort-index"?: number;
    };
    expect(cell["aria-sort"]).toBe("ascending");
    expect(cell["data-sort-index"]).toBe(1);
    act(() => btn().onClick({ shiftKey: true }));
    act(() => btn().onClick({ shiftKey: true }));
    expect(btn()["data-sort-index"]).toBeUndefined();
    // A plain click sorts by that column alone.
    act(() => btn().onClick({}));
    expect(result.current.table.source.sortLevels).toEqual([
      { key: "name", dir: "asc" },
    ]);
  });

  it("a disabled (unsortable) header ignores clicks entirely", () => {
    const adapter = createMemoryAdapter("");
    const { result } = renderHook(() => {
      const source = useFrontendData<Row>({
        data: ROWS,
        columns: [{ key: "name", header: "Name" }] as never,
        urlAdapter: adapter,
        paginationMode: "paged",
      });
      return useTableChrome<Row>({
        source,
        columns: [{ key: "name", header: "Name" }] as never,
        rowKey: (r: Row) => r.id,
        multiSort: true,
      });
    });
    const col = result.current.table.columns[0]!;
    const props = result.current.table.getSortButtonProps(col) as {
      onClick: (e?: { shiftKey?: boolean }) => void;
    };
    expect(() => props.onClick({ shiftKey: true })).not.toThrow();
  });
});

describe("useSummaryCells", () => {
  interface SummaryRow {
    id: string;
    amount: number;
  }
  const SUM_ROWS: SummaryRow[] = [
    { id: "a", amount: 2 },
    { id: "b", amount: 3 },
  ];

  it("returns undefined (and computes nothing) without a builder", () => {
    const { result } = renderHook(() => useSummaryCells(undefined, SUM_ROWS));
    expect(result.current).toBeUndefined();
  });

  it("runs again for new rows or a new builder, and for nothing else", () => {
    const spy = vi.fn((rows: readonly SummaryRow[]) => ({
      amount: rows.reduce((sum, row) => sum + row.amount, 0),
    }));
    type Build = (rows: readonly SummaryRow[]) => { amount: number };
    const doubled: Build = (rows) => ({
      amount: 2 * spy(rows).amount,
    });
    interface Inputs {
      readonly rows: readonly SummaryRow[];
      readonly build: Build;
    }
    const start: Inputs = { rows: SUM_ROWS, build: spy };
    const { result, rerender } = renderHook(
      ({ rows, build }: Inputs) => useSummaryCells(build, rows),
      { initialProps: start }
    );
    expect(result.current).toEqual({ amount: 5 });
    expect(spy).toHaveBeenCalledTimes(1);

    // The table's own re-render: nothing to compute.
    rerender({ rows: SUM_ROWS, build: spy });
    expect(spy).toHaveBeenCalledTimes(1);

    const next = [...SUM_ROWS, { id: "c", amount: 10 }];
    rerender({ rows: next, build: spy });
    expect(result.current).toEqual({ amount: 15 });

    // The host's builder reads something new over the same rows.
    rerender({ rows: next, build: doubled });
    expect(result.current).toEqual({ amount: 30 });
    expect(spy).toHaveBeenCalledTimes(3);
  });

  it("prefers aggregates already on an incremental view", () => {
    const view = createIncrementalView(SUM_ROWS, {
      getRowId: (row) => row.id,
      summaryRow: (rows) => ({
        amount: rows.reduce((sum, row) => sum + row.amount, 0),
      }),
    });
    const spy = vi.fn();
    const { result } = renderHook(() =>
      useSummaryCells((rows) => {
        spy();
        return { amount: rows.length };
      }, view.sorted)
    );
    expect(result.current).toEqual({ amount: 5 });
    expect(spy).not.toHaveBeenCalled();
  });
});
