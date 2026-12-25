import { describe, expect, it, vi } from "vitest";

import { PIN_Z } from "../columns/columnLayoutModel";
import {
  documentOffsetTop,
  entryKeys,
  measureRowDetailAsPair,
  measureWindowScrollMargin,
  virtualListElement,
} from "../virtual/windowMath";
import {
  cellAttributes,
  chromeColumnPlan,
  columnAriaSort,
  columnTextAlign,
  DESKTOP_ACTIONS_WIDTH,
  DESKTOP_EXPANSION_WIDTH,
  DESKTOP_SELECTION_WIDTH,
  desktopBodyPinStyle,
  desktopChromeMetrics,
  desktopDetailMeasureRef,
  desktopEdgeHeadPin,
  desktopHasPinned,
  desktopHeadCellGeometry,
  desktopPinSignature,
  desktopRowMeasureRef,
  desktopScrollBoxStyle,
  extraRowCoveredSlots,
  headerCellAttributes,
  headerRowAttributes,
  type MeasuredRailWidths,
  observeRailWidths,
  observeScrollBoxWidth,
  pinnedRowIds,
  readRailWidths,
  rowAttributes,
  searchInputAttributes,
  sortButtonAttributes,
  sortIndexOf,
  sortLevelOf,
  sourceWindowStart,
  tableAttributes,
} from "./chromeModel";
import { REORDER_COLUMN_WIDTH } from "./leanAssembly";

const leads = { start: 0, end: 0 };
const pinOffset = (key: string) =>
  key === "name" ? { side: "start" as const, inset: 0 } : undefined;

describe("desktop layout", () => {
  it("sums the injected columns into pin leads", () => {
    expect(
      desktopChromeMetrics({
        expandable: true,
        showReorder: true,
        hasSelection: true,
        showActions: true,
      })
    ).toEqual({
      leads: {
        start:
          DESKTOP_EXPANSION_WIDTH +
          REORDER_COLUMN_WIDTH +
          DESKTOP_SELECTION_WIDTH,
        end: DESKTOP_ACTIONS_WIDTH,
      },
      extraMinWidth:
        DESKTOP_EXPANSION_WIDTH +
        REORDER_COLUMN_WIDTH +
        DESKTOP_SELECTION_WIDTH +
        DESKTOP_ACTIONS_WIDTH,
      expansionLead: DESKTOP_EXPANSION_WIDTH,
      reorderLead: REORDER_COLUMN_WIDTH,
      selectionLead: DESKTOP_EXPANSION_WIDTH + REORDER_COLUMN_WIDTH,
      expansion: DESKTOP_EXPANSION_WIDTH,
      selection: DESKTOP_SELECTION_WIDTH,
      actions: DESKTOP_ACTIONS_WIDTH,
      includeExpansionInLeads: true,
      railInsets: {
        expand: 0,
        reorder: DESKTOP_EXPANSION_WIDTH,
        selection: DESKTOP_EXPANSION_WIDTH + REORDER_COLUMN_WIDTH,
        actions: 0,
      },
      railSignature: "",
    });
    const kit = desktopChromeMetrics({
      expandable: true,
      showReorder: false,
      hasSelection: false,
      showActions: false,
      widths: { expansion: 40, includeExpansionInLeads: false },
    });
    expect(kit.leads).toEqual({ start: 0, end: 0 });
    expect(kit.expansion).toBe(40);
  });

  it("pins columns past the rails' rendered widths, not their reserved ones", () => {
    const metrics = desktopChromeMetrics({
      expandable: true,
      showReorder: true,
      hasSelection: true,
      showActions: true,
      measured: { expansion: 65.5, reorder: 44, selection: 58, actions: 98 },
    });
    expect(metrics.leads).toEqual({ start: 65.5 + 44 + 58, end: 98 });
    expect(metrics.expansionLead).toBe(65.5);
    expect(metrics.reorderLead).toBe(44);
    expect(metrics.selectionLead).toBe(65.5 + 44);
    expect(metrics.railInsets).toEqual({
      expand: 0,
      reorder: 65.5,
      selection: 65.5 + 44,
      actions: 0,
    });
    expect(metrics.railSignature).toBe("65.5:44:58:98::");
    // The table's own border sits before the first rail and after the last.
    const bordered = desktopChromeMetrics({
      expandable: false,
      showReorder: false,
      hasSelection: true,
      showActions: true,
      measured: { selection: 52, actions: 90, edgeStart: 1, edgeEnd: 0.5 },
    });
    expect(bordered.leads).toEqual({ start: 53, end: 90.5 });
    expect(bordered.railInsets).toEqual({
      expand: 1,
      reorder: 1,
      selection: 1,
      actions: 0.5,
    });
    // The table's minimum width still reserves the declared widths.
    expect(metrics.extraMinWidth).toBe(
      DESKTOP_EXPANSION_WIDTH +
        REORDER_COLUMN_WIDTH +
        DESKTOP_SELECTION_WIDTH +
        DESKTOP_ACTIONS_WIDTH
    );
    // A rail that does not render reserves nothing, measured or not.
    expect(
      desktopChromeMetrics({
        expandable: false,
        showReorder: false,
        hasSelection: true,
        showActions: false,
        measured: { expansion: 65, selection: 52 },
      }).leads
    ).toEqual({ start: 52, end: 0 });
    // A rail measured before it rendered falls back to its reserved width.
    expect(
      desktopChromeMetrics({
        expandable: false,
        showReorder: false,
        hasSelection: true,
        showActions: true,
        measured: { actions: 90 },
      }).leads
    ).toEqual({ start: DESKTOP_SELECTION_WIDTH, end: 90 });
  });

  it("reads each rail's rendered width from the header", () => {
    const head = document.createElement("thead");
    head.innerHTML = `<tr>
      <th data-adapttable-part="expand-header"></th>
      <th data-adapttable-part="reorder-header"></th>
      <th data-adapttable-part="selection-header"></th>
      <th data-adapttable-part="header-cell"></th>
      <th data-adapttable-part="actions-header"></th>
    </tr>`;
    const widths: Record<string, number> = {
      "expand-header": 40.25,
      "selection-header": 52,
      "actions-header": 133,
    };
    for (const cell of head.querySelectorAll<HTMLElement>("th")) {
      const width = widths[cell.dataset.adapttablePart ?? ""] ?? 0;
      cell.getBoundingClientRect = () => ({ width }) as DOMRect;
    }
    expect(readRailWidths(head)).toEqual({
      expansion: 40.25,
      selection: 52,
      actions: 133,
    });
    expect(readRailWidths(document.createElement("thead"))).toEqual({});
  });

  it("reads how far the header cells sit inside the box they stick to", () => {
    // A 300 px scroller with a 1 px border; the table inside it has its own
    // 1 px border at the start and half a collapsed one at the end.
    const scroller = document.createElement("div");
    scroller.style.overflowX = "auto";
    const table = document.createElement("table");
    table.innerHTML = `<thead><tr>
      <th data-adapttable-part="selection-header"></th>
      <th data-adapttable-part="header-cell"></th>
    </tr></thead>`;
    scroller.append(table);
    document.body.append(scroller);
    const [selection, cell] = [...table.querySelectorAll("th")];
    const box = (left: number, right: number) => () =>
      ({ left, right, width: right - left }) as DOMRect;
    const metrics = (values: Record<string, number>) => {
      for (const [key, value] of Object.entries(values))
        Object.defineProperty(scroller, key, { value, configurable: true });
    };
    scroller.getBoundingClientRect = box(10, 312);
    metrics({
      clientLeft: 1,
      clientWidth: 300,
      scrollLeft: 0,
      scrollWidth: 400,
    });
    table.getBoundingClientRect = box(11, 411);
    selection!.getBoundingClientRect = box(13, 65);
    cell!.getBoundingClientRect = box(65, 410.5);
    const head = table.querySelector("thead")!;
    expect(readRailWidths(head)).toEqual({
      selection: 52,
      edgeStart: 2,
      edgeEnd: 0.5,
    });
    // Scrolled: the cells move, their place in the content does not.
    metrics({ scrollLeft: 50 });
    selection!.getBoundingClientRect = box(-37, 15);
    cell!.getBoundingClientRect = box(15, 360.5);
    expect(readRailWidths(head)).toMatchObject({ edgeStart: 2, edgeEnd: 0.5 });
    // Right to left: the start edge is the right one; scrolling is negative.
    table.style.direction = "rtl";
    metrics({ scrollLeft: 0 });
    selection!.getBoundingClientRect = box(257, 309);
    cell!.getBoundingClientRect = box(-88.5, 257);
    expect(readRailWidths(head)).toMatchObject({ edgeStart: 2, edgeEnd: 0.5 });
    scroller.remove();
  });

  it("reads the table's edges past a sticky rail held in place while scrolled", () => {
    const scroller = document.createElement("div");
    scroller.style.overflowX = "auto";
    const table = document.createElement("table");
    table.style.borderCollapse = "separate";
    table.style.borderSpacing = "0px";
    table.style.setProperty("border-inline-start-width", "1px");
    table.style.setProperty("border-inline-end-width", "1px");
    table.innerHTML = `<thead><tr>
      <th data-adapttable-part="selection-header" style="position: sticky"></th>
      <th data-adapttable-part="header-cell"></th>
      <th data-adapttable-part="actions-header" style="position: sticky"></th>
    </tr></thead>`;
    scroller.append(table);
    document.body.append(scroller);
    const [selection, cell, actions] = [...table.querySelectorAll("th")];
    const box = (left: number, right: number) => () =>
      ({ left, right, width: right - left }) as DOMRect;
    const metrics = (values: Record<string, number>) => {
      for (const [key, value] of Object.entries(values))
        Object.defineProperty(scroller, key, { value, configurable: true });
    };
    // A 300 px box holding a 1000 px table with a 1 px border, scrolled
    // 400 px along: the table moved, while both sticky rails stay at the
    // box's edges, so the table's border is what sits inside the box.
    scroller.getBoundingClientRect = box(10, 310);
    metrics({
      clientLeft: 0,
      clientWidth: 300,
      scrollLeft: 400,
      scrollWidth: 1000,
    });
    table.getBoundingClientRect = box(-390, 610);
    selection!.getBoundingClientRect = box(10, 60);
    cell!.getBoundingClientRect = box(-340, 560);
    actions!.getBoundingClientRect = box(250, 310);
    const head = table.querySelector("thead")!;
    expect(readRailWidths(head)).toEqual({
      selection: 50,
      actions: 60,
      edgeStart: 1,
      edgeEnd: 1,
    });
    // Right to left: scrolled 400 px towards the end, which is negative.
    table.style.direction = "rtl";
    metrics({ scrollLeft: -400 });
    table.getBoundingClientRect = box(-290, 710);
    selection!.getBoundingClientRect = box(260, 310);
    actions!.getBoundingClientRect = box(10, 70);
    expect(readRailWidths(head)).toEqual({
      selection: 50,
      actions: 60,
      edgeStart: 1,
      edgeEnd: 1,
    });
    scroller.remove();
  });

  it("keeps the gap a sticky rail showed at rest once the table scrolls", () => {
    const scroller = document.createElement("div");
    scroller.style.overflowX = "auto";
    const table = document.createElement("table");
    // A collapsed 1px border: the border model would say half a pixel at
    // each edge; this table's cells sit a whole pixel in.
    table.style.borderCollapse = "collapse";
    table.style.setProperty("border-inline-start-width", "1px");
    table.style.setProperty("border-inline-end-width", "1px");
    table.innerHTML = `<thead><tr>
      <th data-adapttable-part="selection-header" style="position: sticky"></th>
      <th data-adapttable-part="header-cell"></th>
      <th data-adapttable-part="actions-header" style="position: sticky"></th>
    </tr></thead>`;
    scroller.append(table);
    document.body.append(scroller);
    const [selection, , actions] = [...table.querySelectorAll("th")];
    const box = (left: number, right: number) => () =>
      ({ left, right, width: right - left }) as DOMRect;
    const metrics = (values: Record<string, number>) => {
      for (const [key, value] of Object.entries(values))
        Object.defineProperty(scroller, key, { value, configurable: true });
    };
    scroller.getBoundingClientRect = box(10, 310);
    metrics({ clientLeft: 0, clientWidth: 300, scrollWidth: 1000 });
    const head = table.querySelector("thead")!;
    // At rest the start rail stands where the table put it.
    metrics({ scrollLeft: 0 });
    table.getBoundingClientRect = box(10, 1010);
    selection!.getBoundingClientRect = box(11, 61);
    actions!.getBoundingClientRect = box(250, 310);
    expect(readRailWidths(head)).toMatchObject({ edgeStart: 1 });
    // Scrolled to the end, the end rail does too, and the start rail has
    // been pushed: the gap read at rest still holds.
    metrics({ scrollLeft: 700 });
    table.getBoundingClientRect = box(-690, 310);
    selection!.getBoundingClientRect = box(10, 60);
    actions!.getBoundingClientRect = box(249, 309);
    expect(readRailWidths(head)).toMatchObject({ edgeStart: 1, edgeEnd: 1 });
    // Back in the middle, both pushed: both remembered gaps hold.
    metrics({ scrollLeft: 300 });
    table.getBoundingClientRect = box(-290, 710);
    selection!.getBoundingClientRect = box(10, 60);
    actions!.getBoundingClientRect = box(250, 310);
    expect(readRailWidths(head)).toMatchObject({ edgeStart: 1, edgeEnd: 1 });
    scroller.remove();
  });

  it("measures against the page when nothing around the table scrolls", () => {
    const table = document.createElement("table");
    table.innerHTML = `<thead><tr><th></th></tr></thead>`;
    document.body.append(table);
    table.getBoundingClientRect = () =>
      ({ left: 8, right: 108, width: 100 }) as DOMRect;
    table.querySelector("th")!.getBoundingClientRect = () =>
      ({ left: 9, right: 107, width: 98 }) as DOMRect;
    expect(readRailWidths(table.querySelector("thead")!)).toEqual({
      edgeStart: 9,
    });
    table.remove();
  });

  it("reports rail widths when they change, and stops when disposed", () => {
    const observers: { fire(): void; cells: Element[]; off: boolean }[] = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        readonly entry: { fire(): void; cells: Element[]; off: boolean } = {
          fire: () => undefined,
          cells: [],
          off: false,
        };
        constructor(read: () => void) {
          this.entry.fire = read;
          observers.push(this.entry);
        }
        observe(cell: Element) {
          this.entry.cells.push(cell);
        }
        disconnect() {
          this.entry.off = true;
        }
      }
    );
    const head = document.createElement("thead");
    head.innerHTML = `<tr><th data-adapttable-part="selection-header"></th></tr>`;
    const cell = head.querySelector("th")!;
    let width = 40;
    cell.getBoundingClientRect = () => ({ width }) as DOMRect;
    const seen: MeasuredRailWidths[] = [];
    const stop = observeRailWidths(head, (widths) => seen.push(widths));
    expect(seen).toEqual([{ selection: 40 }]);
    expect(observers[0]!.cells).toEqual([cell]);
    observers[0]!.fire();
    expect(seen).toHaveLength(1);
    width = 52;
    observers[0]!.fire();
    expect(seen).toEqual([{ selection: 40 }, { selection: 52 }]);
    stop();
    expect(observers[0]!.off).toBe(true);
    vi.unstubAllGlobals();
  });

  it("follows a rail that appears or goes", async () => {
    const head = document.createElement("thead");
    head.innerHTML = `<tr><th data-adapttable-part="header-cell"></th></tr>`;
    const seen: MeasuredRailWidths[] = [];
    const stop = observeRailWidths(head, (widths) => seen.push(widths));
    const rail = document.createElement("th");
    rail.dataset.adapttablePart = "actions-header";
    rail.getBoundingClientRect = () => ({ width: 90 }) as DOMRect;
    head.querySelector("tr")!.append(rail);
    await Promise.resolve();
    expect(seen).toEqual([{}, { actions: 90 }]);
    rail.remove();
    await Promise.resolve();
    expect(seen).toEqual([{}, { actions: 90 }, {}]);
    stop();
    head.querySelector("tr")!.append(rail);
    await Promise.resolve();
    expect(seen).toHaveLength(3);
  });

  it("reports the scroll box's width when it changes, and stops when disposed", () => {
    const observers: { fire(): void; off: boolean }[] = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        readonly entry = { fire: () => undefined as void, off: false };
        constructor(read: () => void) {
          this.entry.fire = read;
          observers.push(this.entry);
        }
        observe() {
          return undefined;
        }
        disconnect() {
          this.entry.off = true;
        }
      }
    );
    const box = document.createElement("div");
    box.dataset.adapttablePart = "scroll-box";
    box.innerHTML = "<table><thead><tr><th></th></tr></thead></table>";
    let width = 640;
    Object.defineProperty(box, "clientWidth", { get: () => width });
    const seen: number[] = [];
    const stop = observeScrollBoxWidth(box.querySelector("thead")!, (next) =>
      seen.push(next)
    );
    expect(seen).toEqual([640]);
    observers[0]!.fire();
    expect(seen).toEqual([640]);
    width = 480;
    observers[0]!.fire();
    expect(seen).toEqual([640, 480]);
    stop();
    expect(observers[0]!.off).toBe(true);
    vi.unstubAllGlobals();
  });

  it("observes no scroll box outside one, or where nothing observes resizes", () => {
    const seen: number[] = [];
    observeScrollBoxWidth(document.createElement("thead"), (next) =>
      seen.push(next)
    )();
    vi.stubGlobal("ResizeObserver", undefined);
    const box = document.createElement("div");
    box.dataset.adapttablePart = "scroll-box";
    box.innerHTML = "<span></span>";
    observeScrollBoxWidth(box.querySelector("span")!, (next) =>
      seen.push(next)
    )();
    expect(seen).toEqual([]);
    vi.unstubAllGlobals();
  });

  it("measures once where nothing observes resizes", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    vi.stubGlobal("MutationObserver", undefined);
    const head = document.createElement("thead");
    const seen: MeasuredRailWidths[] = [];
    observeRailWidths(head, (widths) => seen.push(widths))();
    expect(seen).toEqual([{}]);
    vi.unstubAllGlobals();
  });

  it("says whether anything is pinned", () => {
    const columns = [{ key: "name" }, { key: "age" }];
    expect(desktopHasPinned(columns, pinOffset, false, false)).toBe(true);
    expect(desktopHasPinned(columns, undefined, false, false)).toBe(false);
    expect(desktopHasPinned(columns, undefined, true, false)).toBe(true);
    expect(desktopHasPinned(columns, undefined, false, true)).toBe(true);
  });

  it("scrolls a bounded box on both axes and a page sideways only when needed", () => {
    expect(desktopScrollBoxStyle(300, false)).toEqual({
      maxHeight: 300,
      overflowX: "auto",
      overflowY: "auto",
    });
    expect(desktopScrollBoxStyle(undefined, true)).toEqual({
      overflowX: "auto",
    });
    expect(desktopScrollBoxStyle(undefined, false)).toBeUndefined();
  });

  it("digests every pin side and inset", () => {
    expect(
      desktopPinSignature([{ key: "name" }, { key: "age" }], pinOffset)
    ).toBe("name:start:0|");
    expect(desktopPinSignature([{ key: "age" }], undefined)).toBe("");
  });

  it("measures a scroll row or its pair, never a pinned row", () => {
    const measureElement = vi.fn();
    const pair = {
      row: vi.fn(() => measureElement),
      detail: vi.fn(() => measureElement),
    };
    expect(
      desktopRowMeasureRef("top", pair, 0, measureElement)
    ).toBeUndefined();
    expect(desktopRowMeasureRef(undefined, pair, 3, undefined)).toBe(
      measureElement
    );
    expect(pair.row).toHaveBeenCalledWith(3);
    expect(desktopRowMeasureRef(undefined, undefined, 0, measureElement)).toBe(
      measureElement
    );
    expect(desktopDetailMeasureRef(undefined, pair, 2)).toBe(measureElement);
    expect(pair.detail).toHaveBeenCalledWith(2);
    expect(desktopDetailMeasureRef("bottom", pair, 2)).toBeUndefined();
    expect(desktopDetailMeasureRef(undefined, undefined, 2)).toBeUndefined();
  });

  it("combines column and row pins on a body cell", () => {
    expect(
      desktopBodyPinStyle("age", pinOffset, leads, undefined, 0)
    ).toBeUndefined();
    expect(
      desktopBodyPinStyle("name", pinOffset, leads, undefined, 0)
    ).toMatchObject({
      position: "sticky",
      insetInlineStart: 0,
      zIndex: PIN_Z.body,
    });
    expect(
      desktopBodyPinStyle("age", pinOffset, leads, "top", 40)
    ).toMatchObject({
      position: "sticky",
      top: 40,
    });
  });

  it("gives a header cell its pin, width and resize anchoring", () => {
    expect(
      desktopHeadCellGeometry({ key: "name", width: 150 }, { pinOffset, leads })
    ).toEqual({
      pin: expect.objectContaining({
        position: "sticky",
        zIndex: PIN_Z.headerPinned,
      }),
      width: 150,
      anchorsResize: false,
    });
    expect(
      desktopHeadCellGeometry(
        { key: "age" },
        { leads, columnWidths: { age: 90 }, setWidth: () => undefined }
      )
    ).toEqual({ pin: undefined, width: 90, anchorsResize: true });
  });

  it("pins an injected header cell to its edge only when a column there is pinned", () => {
    expect(desktopEdgeHeadPin("end", false)).toBeUndefined();
    expect(desktopEdgeHeadPin("end", true)).toMatchObject({
      position: "sticky",
      insetInlineEnd: 0,
      zIndex: PIN_Z.headerPinned,
    });
  });
});

describe("header attributes", () => {
  const levels = [
    { key: "name", dir: "asc" as const },
    { key: "age", dir: "desc" as const },
  ];

  it("aligns logically", () => {
    expect(columnTextAlign("center")).toBe("center");
    expect(columnTextAlign("end")).toBe("end");
    expect(columnTextAlign(undefined)).toBe("start");
  });

  it("finds a column's sort level and its badge position", () => {
    expect(sortLevelOf(levels, "age")).toEqual({ key: "age", dir: "desc" });
    expect(sortLevelOf(levels, "id")).toBeUndefined();
    expect(sortIndexOf(levels, "age")).toBe(2);
    expect(sortIndexOf(levels, "id")).toBeUndefined();
    // One sorted column has no position to show.
    expect(sortIndexOf([{ key: "age", dir: "desc" }], "age")).toBeUndefined();
  });

  it("announces aria-sort only on sortable headers", () => {
    expect(columnAriaSort({ key: "a" }, "asc")).toBeUndefined();
    expect(columnAriaSort({ key: "a", sortable: true }, undefined)).toBe(
      "none"
    );
    expect(columnAriaSort({ key: "a", sortable: true }, "asc")).toBe(
      "ascending"
    );
    expect(columnAriaSort({ key: "a", sortable: true }, "desc")).toBe(
      "descending"
    );
  });
});

describe("body plan", () => {
  it("plans the injected columns", () => {
    expect(
      chromeColumnPlan({
        rowActionCount: 0,
        rowEditing: true,
        rowReorder: true,
        rowDetail: false,
        selection: true,
      })
    ).toEqual({
      showActions: true,
      showReorder: true,
      expandable: false,
      hasSelection: true,
      leadingCells: 2,
    });
    expect(
      chromeColumnPlan({
        rowActionCount: 2,
        rowEditing: false,
        rowReorder: false,
        rowDetail: true,
        selection: false,
      })
    ).toMatchObject({ showActions: true, leadingCells: 1 });
  });

  it("collects pinned row ids from both edges", () => {
    const ids = pinnedRowIds(
      (row: { id: string }) => row.id,
      [{ id: "1" }],
      [{ id: "9" }]
    );
    expect([...ids]).toEqual(["1", "9"]);
    expect(
      pinnedRowIds((row: { id: string }) => row.id, undefined, undefined).size
    ).toBe(0);
  });

  it("computes covered slots once per anchor row", () => {
    const covered = vi.fn(() => new Set([1]));
    const map = extraRowCoveredSlots(
      [
        { id: "a", kind: "separator", beforeRowId: "r1" },
        { id: "b", kind: "separator", beforeRowId: "r1" },
        { id: "c", kind: "separator" },
      ] as never[],
      covered
    );
    expect([...map.keys()]).toEqual(["r1"]);
    expect(covered).toHaveBeenCalledTimes(1);
    expect(extraRowCoveredSlots(undefined, covered).size).toBe(0);
  });
});

describe("windowing", () => {
  it("keys entries, pairs desktop details and finds the window start", () => {
    expect(entryKeys([{ key: "a" }, { key: "b" }])).toEqual(["a", "b"]);
    expect(entryKeys()).toEqual([]);
    expect(measureRowDetailAsPair(false, () => null)).toBe(true);
    expect(measureRowDetailAsPair(true, () => null)).toBe(false);
    expect(measureRowDetailAsPair(false, undefined)).toBe(false);
    expect(
      sourceWindowStart({ paginationMode: "paged", page: 3, limit: 10 })
    ).toBe(20);
    expect(
      sourceWindowStart({ paginationMode: "paged", page: 0, limit: 10 })
    ).toBe(0);
    expect(
      sourceWindowStart({ paginationMode: "infinite", page: 3, limit: 10 })
    ).toBe(0);
  });

  it("measures the list's document offset", () => {
    const root = document.createElement("div");
    const tbody = document.createElement("div");
    tbody.dataset.adapttablePart = "tbody";
    root.append(tbody);
    vi.spyOn(tbody, "getBoundingClientRect").mockReturnValue({
      top: 120,
    } as DOMRect);
    expect(virtualListElement(null)).toBeNull();
    expect(virtualListElement(root)).toBe(tbody);
    const bare = document.createElement("div");
    expect(virtualListElement(bare)).toBe(bare);
    expect(measureWindowScrollMargin(root)).toBe(120);
    expect(measureWindowScrollMargin(null)).toBe(0);
    vi.spyOn(bare, "getBoundingClientRect").mockReturnValue({
      top: -50,
    } as DOMRect);
    expect(documentOffsetTop(bare)).toBe(0);
  });
});

describe("prop getters", () => {
  const sizing = { flexShares: {}, columnWidths: { age: 80 } };

  it("names the table and its header row", () => {
    expect(tableAttributes("rtl", "People")).toEqual({
      role: "table",
      dir: "rtl",
      "aria-label": "People",
    });
    expect(headerRowAttributes()).toEqual({ role: "row" });
  });

  it("announces the direction and position of each sorted column", () => {
    const sort = {
      sortLevels: [
        { key: "age", dir: "desc" as const },
        { key: "name", dir: "asc" as const },
      ],
    };
    expect(
      headerCellAttributes(
        { key: "age", sortable: true, align: "end" },
        sort,
        sizing
      )
    ).toEqual({
      role: "columnheader",
      scope: "col",
      "aria-sort": "descending",
      "data-sort-index": 1,
      "data-column-key": "age",
      style: {
        textAlign: "end",
        width: 80,
        minWidth: undefined,
        maxWidth: undefined,
      },
    });
    expect(
      headerCellAttributes({ key: "name", sortable: true }, sort, sizing)[
        "aria-sort"
      ]
    ).toBe("ascending");
  });

  it("sorts or extends the chain from the sort button", () => {
    const toggleSort = vi.fn();
    const toggleSortLevel = vi.fn();
    const options = {
      sortLevels: [],
      sortByLabel: "Sort by",
      multiSort: true,
      toggleSort,
      toggleSortLevel,
    };
    const button = sortButtonAttributes(
      { key: "age", sortable: true, header: "Age" },
      options
    );
    expect(button["aria-label"]).toBe("Sort by: Age");
    button.onClick();
    button.onClick({ shiftKey: true });
    expect(toggleSort).toHaveBeenCalledWith("age");
    expect(toggleSortLevel).toHaveBeenCalledWith("age");
    const single = sortButtonAttributes(
      { key: "age", sortable: true },
      {
        ...options,
        multiSort: false,
      }
    );
    expect(single["aria-label"]).toBe("Sort by: age");
    single.onClick({ shiftKey: true });
    expect(toggleSort).toHaveBeenCalledTimes(2);
    const fixed = sortButtonAttributes({ key: "id" }, options);
    expect(fixed.disabled).toBe(true);
    fixed.onClick();
    expect(toggleSort).toHaveBeenCalledTimes(2);
  });

  it("names rows and cells", () => {
    expect(rowAttributes("7", 2, true)).toEqual({
      role: "row",
      "data-adapttable-part": "row",
      "data-row-id": "7",
      "data-index": 2,
      "aria-selected": true,
    });
    expect(cellAttributes({ key: "name" }, sizing)).toEqual({
      role: "cell",
      "data-column-key": "name",
      style: { textAlign: "start" },
    });
  });

  it("wires the search input", () => {
    const onValue = vi.fn();
    const input = searchInputAttributes(
      "ada",
      { searchPlaceholder: "Search…", search: "Search" },
      onValue
    );
    expect(input).toMatchObject({
      type: "search",
      role: "searchbox",
      value: "ada",
      placeholder: "Search…",
      "aria-label": "Search",
    });
    input.onChange({ currentTarget: { value: "bob" } });
    expect(onValue).toHaveBeenCalledWith("bob");
  });
});
