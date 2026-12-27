/**
 * Grouped rows and card lists windowed by `virtualize()`: the entries outside
 * the window keep their space, so the last of them can be scrolled to.
 */
import {
  KEYED_WINDOW,
  type KeyedWindowSlotProps,
  slotRender,
  type TableFeature,
} from "@adapttable/react/adapter";
import { virtualize as headlessVirtualize } from "@adapttable/react/features";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "./data-table.test-utils";
import { findInTable } from "./find-in-table";
import type { ColumnDef } from "./index";
import { pinnedSummaryRows } from "./pinned-summary-rows";
import { virtualize } from "./virtualize";

interface Row {
  id: string;
  team: string;
  name: string;
  size: number;
  parentId?: string;
}

const GROUPS = 20;
const PER_GROUP = 10;
const ROWS: Row[] = Array.from({ length: GROUPS * PER_GROUP }, (_, i) => ({
  id: String(i),
  team: `Team ${String(Math.floor(i / PER_GROUP)).padStart(2, "0")}`,
  name: `Name ${i}`,
  size: 1,
}));
const LAST_NAME = `Name ${ROWS.length - 1}`;
/** Every group's header and rows. */
const ENTRIES = ROWS.length + GROUPS;

const columns: ColumnDef<Row>[] = [
  { key: "team", header: "Team", accessor: (r) => r.team },
  { key: "name", header: "Name", accessor: (r) => r.name },
  { key: "size", header: "Size", accessor: (r) => r.size },
];

type TableProps = Partial<
  Omit<Parameters<typeof DataTable<Row>>[0], "mode" | "source">
>;

function mount(props: TableProps) {
  return render(
    <DataTable<Row>
      data={ROWS}
      columns={columns}
      rowKey={(r) => r.id}
      urlSync={false}
      paginationMode="infinite"
      defaults={{ limit: ROWS.length }}
      {...props}
    />
  );
}

const parts = (name: string) => [
  ...document.querySelectorAll<HTMLElement>(`[data-adapttable-part="${name}"]`),
];
const texts = () => document.body.textContent;

/**
 * jsdom has no layout, so a feature that fills the window's slot with a fixed
 * slice stands in for the virtualizer, and keeps what the table asked for.
 */
function fixedWindow(from: number, count: number) {
  const asked: KeyedWindowSlotProps[] = [];
  const measured: Element[] = [];
  const measureElement = (node: Element | null) => {
    if (node) measured.push(node);
  };
  const feature: TableFeature<Row> = {
    id: "virtualize",
    apply: () => ({ virtualize: true }),
    renders: [
      slotRender(KEYED_WINDOW, (slotProps: KeyedWindowSlotProps) => {
        const { children, enabled, keys } = slotProps;
        if (enabled) asked.push(slotProps);
        return children({
          enabled,
          indices: enabled
            ? Array.from({ length: count }, (_, i) => from + i)
            : keys.map((_, index) => index),
          paddingTop: enabled ? 320 : 0,
          paddingBottom: enabled ? 2400 : 0,
          measureElement: enabled ? measureElement : undefined,
        });
      }),
    ],
  };
  return { feature, asked, measured };
}

describe("a windowed grouped table (antd)", () => {
  it("keeps the space of the entries above and below the window", () => {
    const { feature } = fixedWindow(5, 8);
    mount({ groupBy: "team", forceMobile: false, features: [feature] });

    const body = [...parts("tbody")[0]!.children].filter((row) =>
      row.hasAttribute("data-adapttable-part")
    );
    expect(body).toHaveLength(10);
    const [above, below] = [body[0]!, body.at(-1)!];
    for (const [spacer, height] of [
      [above, "320px"],
      [below, "2400px"],
    ] as const) {
      expect(spacer).toHaveAttribute("data-adapttable-part", "virtual-spacer");
      expect(spacer).toHaveAttribute("aria-hidden", "true");
      expect(
        spacer.querySelector<HTMLElement>('td[style*="height"]')
      ).toHaveStyle({ height, padding: "0px" });
    }
    expect(parts("row").map((row) => row.dataset.rowId)).toEqual([
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "10",
    ]);
  });

  it("measures every drawn entry at its place among all of them", () => {
    const { feature, measured } = fixedWindow(5, 8);
    mount({
      groupBy: "team",
      forceMobile: false,
      features: [
        feature,
        pinnedSummaryRows<Row>({
          top: [{ id: "t", team: "", name: "Total", size: 200 }],
        }),
      ],
    });

    const at = new Map(
      measured.map((node) => [
        (node as HTMLElement).dataset.rowId ?? "group",
        node.getAttribute("data-index"),
      ])
    );
    // Entry 5 is the first group's fifth row, entry 11 the second's header.
    expect(at.get("4")).toBe("5");
    expect(at.get("group")).toBe("11");
    expect(at.get("10")).toBe("12");
    expect(at.size).toBe(8);
  });

  it("follows the box antd scrolls, or the page without one", () => {
    const boxed = fixedWindow(0, 4);
    const view = mount({
      groupBy: "team",
      forceMobile: false,
      maxHeight: 300,
      features: [boxed.feature],
    });
    expect(boxed.asked.at(-1)!.getScrollElement?.()).toBe(
      document.querySelector(".ant-table-body")
    );
    expect(boxed.asked.at(-1)!.getScrollElement?.()).not.toBeNull();
    view.unmount();

    const paged = fixedWindow(0, 4);
    mount({ groupBy: "team", forceMobile: false, features: [paged.feature] });
    expect(paged.asked.at(-1)!.getScrollElement).toBeUndefined();
  });

  it("totals every row, drawn or not, and no pinned total", () => {
    const { feature } = fixedWindow(5, 8);
    mount({
      groupBy: "team",
      forceMobile: false,
      features: [
        feature,
        pinnedSummaryRows<Row>({
          bottom: [{ id: "t", team: "", name: "All", size: 999 }],
        }),
      ],
      summaryRow: (rows) => ({
        size: `Sum ${rows.reduce((sum, row) => sum + row.size, 0)}`,
      }),
    });
    expect(parts("summary")[0]).toHaveTextContent(`Sum ${ROWS.length}`);
  });
});

describe("the last group of a windowed table (antd)", () => {
  const BOX_HEIGHT = 300;
  const ROW_HEIGHT = 50;
  const isBox = (element: HTMLElement) => element.matches(".ant-table-body");

  beforeEach(() => {
    const sized = (element: HTMLElement) =>
      isBox(element) ? BOX_HEIGHT : ROW_HEIGHT;
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
      function (this: HTMLElement) {
        return sized(this);
      }
    );
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(
      function (this: HTMLElement) {
        return sized(this);
      }
    );
  });
  afterEach(() => vi.restoreAllMocks());

  // The grouping brings the window of its rows, so the headless feature
  // windows them as the kit's own does.
  it.each([
    ["the kit's virtualize", virtualize],
    ["the headless virtualize", headlessVirtualize],
  ])("is reached by scrolling its box to the end with %s", (_, windowed) => {
    mount({
      groupBy: "team",
      forceMobile: false,
      maxHeight: BOX_HEIGHT,
      features: [windowed({ estimateRowSize: ROW_HEIGHT })],
    });
    const box = document.querySelector<HTMLElement>(".ant-table-body")!;
    expect(texts()).toContain("Name 0");
    expect(texts()).not.toContain(LAST_NAME);
    const drawn = parts("row").length + parts("group-row").length;
    expect(drawn).toBeLessThan(ENTRIES / 2);

    act(() => {
      box.scrollTop = ENTRIES * ROW_HEIGHT - BOX_HEIGHT;
      fireEvent.scroll(box);
    });
    expect(texts()).toContain(LAST_NAME);
    expect(parts("row").some((row) => row.dataset.rowId === "0")).toBe(false);
  });

  it("is reached by find in a flat table antd windows itself", async () => {
    mount({
      forceMobile: false,
      maxHeight: BOX_HEIGHT,
      features: [
        virtualize({ estimateRowSize: ROW_HEIGHT }),
        findInTable({ button: true }),
      ],
    });
    expect(texts()).toContain("Name 0");
    expect(texts()).not.toContain(LAST_NAME);
    fireEvent.click(parts("find-button")[0]!);
    fireEvent.change(parts("find-bar")[0]!.querySelector("input")!, {
      target: { value: LAST_NAME },
    });
    await waitFor(() => {
      expect(parts("row").map((row) => row.dataset.rowId)).toContain(
        String(ROWS.length - 1)
      );
    });
  });
});

describe("printing a windowed table (antd)", () => {
  const tree = {
    getParentId: (row: Row) => (row.id === "1" ? "0" : undefined),
    expandedIds: ["0"],
    onExpandedIdsChange: () => undefined,
  };
  it.each<[string, TableProps]>([
    ["groups", { groupBy: "team" }],
    ["groups in a box", { groupBy: "team", maxHeight: 300 }],
    ["a tree", tree],
    ["rows", {}],
    ["group cards", { groupBy: "team", forceMobile: true, maxHeight: 300 }],
    ["tree cards", { ...tree, forceMobile: true, maxHeight: 300 }],
  ])("draws every row of %s before the page is read", (_, props) => {
    mount({ forceMobile: false, features: [virtualize()], ...props });
    const drawn = () => document.querySelectorAll("[data-row-id]").length;
    const windowed = drawn();
    expect(windowed).toBeLessThan(ROWS.length);

    act(() => {
      window.dispatchEvent(new Event("beforeprint"));
      // `window.print()` reads the page as soon as its listeners return.
      expect(drawn()).toBe(ROWS.length);
      expect(parts("virtual-spacer")).toHaveLength(0);
    });
    act(() => {
      window.dispatchEvent(new Event("afterprint"));
    });
    expect(drawn()).toBeLessThan(ROWS.length);
  });
});

describe("windowed card lists (antd)", () => {
  const cardIds = () => parts("card").map((card) => card.dataset.rowId);
  const spacerHeights = () =>
    parts("virtual-spacer").map((spacer) => spacer.style.height);

  it("keeps the space around the groups in the window", () => {
    const { feature, asked } = fixedWindow(5, 8);
    mount({ groupBy: "team", forceMobile: true, features: [feature] });

    expect(asked.at(-1)!.cards).toHaveLength(ENTRIES);
    expect(asked.at(-1)!.cards![0]).toMatchObject({ full: true });
    expect(cardIds()).toEqual(["4", "5", "6", "7", "8", "9", "10"]);
    expect(parts("group-card")).toHaveLength(1);
    expect(spacerHeights()).toEqual(["320px", "2400px"]);
  });

  it("windows the open rows of a tree", () => {
    const tree = ROWS.map((row, index) => ({
      ...row,
      parentId: index % PER_GROUP === 0 ? undefined : String(index - 1),
    }));
    const { feature, asked } = fixedWindow(5, 8);
    mount({
      data: tree,
      getParentId: (row) => row.parentId,
      forceMobile: true,
      features: [feature],
    });

    // Every branch is closed, so the list holds the roots alone.
    expect(asked.at(-1)!.cards).toHaveLength(GROUPS);
    expect(cardIds()).toEqual([5, 6, 7, 8, 9, 10, 11, 12].map((n) => `${n}0`));
    expect(spacerHeights()).toEqual(["320px", "2400px"]);
  });

  it("leaves the pinned rows out of the window", () => {
    const { feature, asked } = fixedWindow(0, 3);
    mount({
      forceMobile: true,
      pinnedRowIds: { top: ["1"], bottom: [] },
      onPinnedRowIdsChange: vi.fn(),
      features: [feature],
    });
    expect(asked.at(-1)!.cards).toHaveLength(ROWS.length - 1);
    expect(cardIds()).toEqual(["1", "0", "2", "3"]);
  });

  it("draws the host's extra rows among the cards", () => {
    mount({
      forceMobile: true,
      extraRows: [{ key: "n", kind: "fullWidth", render: () => "Team note" }],
    });
    expect(parts("full-width-cell")[0]).toHaveTextContent("Team note");
  });
});
