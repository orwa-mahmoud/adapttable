import { pinnedSummaryRowId } from "@adapttable/core";
import {
  cardLineMeasure,
  defaultConfirm,
  insertExtraRows,
  planCardLines,
} from "@adapttable/core/binding";
import { renderHook } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import { useFrontendData } from "../source/useFrontendData";
import { createMemoryAdapter } from "../url/adapter";
import { useTableChrome } from "../useTableChrome";
import type { MobileCardSlot } from "./mobileCardsChrome";
import {
  type MobileCardBodyProps,
  type MobileCardEntry,
  type MobileCardListProps,
  mobileCardPropsEqual,
  type MobileCardSlotKit,
  mobileCardSlots,
} from "./mobileCardSlots";

interface Row {
  id: string;
  name: string;
}

const ROWS: Row[] = [
  { id: "a", name: "Alice" },
  { id: "b", name: "Bob" },
];
const columns: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (row) => row.name },
];

function useTable() {
  const source = useFrontendData<Row>({
    data: ROWS,
    columns,
    urlAdapter: createMemoryAdapter(""),
    paginationMode: "paged",
  });
  return useTableChrome<Row>({ source, columns, rowKey: (row) => row.id })
    .table;
}

/** A kit that records the entries it is handed. */
function recordingKit(): MobileCardSlotKit<Row> & {
  entries: MobileCardEntry<Row>[];
} {
  const entries: MobileCardEntry<Row>[] = [];
  return {
    entries,
    card: (entry) => {
      entries.push(entry);
      return { key: entry.key, props: entry.itemProps, content: null };
    },
    extraCell: (part, content) => createElement("div", { part }, content),
    groupCard: (entry) => entry.key,
  };
}

function slots(
  extra: Partial<MobileCardListProps<Row>>,
  kit: MobileCardSlotKit<Row>
): MobileCardSlot[] {
  const { result } = renderHook(() => {
    const table = useTable();
    return mobileCardSlots(
      {
        table,
        rows: ROWS,
        getRowId: (row) => row.id,
        confirm: defaultConfirm,
        ...extra,
      },
      kit
    );
  });
  return result.current;
}

describe("mobileCardSlots", () => {
  it("hands the kit one entry per row with the shared list-item props", () => {
    const onRowClick = vi.fn();
    const kit = recordingKit();
    const cards = slots(
      { onRowClick, rowClassName: (row) => `row-${row.id}` },
      kit
    );
    expect(cards.map((card) => card.key)).toEqual(["a", "b"]);
    const [first] = kit.entries;
    expect(first?.rowClass).toBe("row-a");
    expect(first?.itemProps).toMatchObject({
      role: "listitem",
      "data-adapttable-part": "card",
      "data-index": 0,
    });
    expect(first?.body.onRowClick).toBe(onRowClick);
    expect(first?.itemProps["aria-posinset"]).toBeUndefined();
  });

  it("names a card's row, so a right-click or a held press finds it", () => {
    const kit = recordingKit();
    slots({ pinnedSummaryTop: [ROWS[0]!] }, kit);
    const rowIds = kit.entries.map((entry) => entry.itemProps["data-row-id"]);
    // A total is no row of the data: it has no menu.
    expect(rowIds).toEqual([undefined, "a", "b"]);
  });

  it("states position and set size in a windowed list", () => {
    const kit = recordingKit();
    slots({ windowStart: 10, cardSetSize: 50 }, kit);
    expect(kit.entries[1]?.itemProps).toMatchObject({
      "aria-posinset": 12,
      "aria-setsize": 50,
    });
  });

  it("keeps a pinned total free of row interactions", () => {
    const kit = recordingKit();
    slots({ pinnedSummaryTop: [ROWS[0]!], onRowClick: vi.fn() }, kit);
    const total = kit.entries.find((entry) => entry.pinned);
    expect(total?.key).toBe(pinnedSummaryRowId("top", 0));
    expect(total?.body.onRowClick).toBeUndefined();
    expect(total?.body.onToggleSelect).toBeUndefined();
    expect(total?.itemProps["data-adapttable-part"]).not.toBe("card");
  });

  it("opens no detail without a detail renderer", () => {
    const kit = recordingKit();
    const expansion = {
      isExpanded: () => true,
      toggle: vi.fn(),
    } as unknown as MobileCardListProps<Row>["expansion"];
    slots({ expansion }, kit);
    expect(kit.entries[0]?.body.expanded).toBe(false);
    expect(kit.entries[0]?.body.onToggleExpand).toBeUndefined();
  });

  it("places extra rows with the kit's cell and props", () => {
    const kit = {
      ...recordingKit(),
      extraProps: (kind: string) => ({ "data-kind": kind }),
    };
    const cards = slots(
      {
        extraRows: [{ key: "sep", kind: "separator", beforeRowId: "b" }],
        assembly: { insertExtraRows },
      },
      kit
    );
    expect(cards.map((card) => card.key)).toEqual(["a", "sep", "b"]);
    const separator = cards[1];
    expect(separator?.props).toMatchObject({
      role: "separator",
      "data-kind": "separator",
    });
  });

  it("draws group cards and leaf cards from the grouping", () => {
    const kit = recordingKit();
    const toggle = vi.fn();
    const cards = slots(
      {
        grouping: {
          entries: [
            {
              kind: "group",
              key: "g1",
              label: "All",
              level: 0,
              leafIds: ["a"],
              collapsed: false,
            },
            { kind: "row", key: "a", row: ROWS[0]!, index: 0 },
          ] as unknown as NonNullable<
            MobileCardListProps<Row>["grouping"]
          >["entries"],
          collapsed: { toggle },
          showMore: vi.fn(),
        },
      },
      kit
    );
    expect(cards[0]).toMatchObject({
      key: "g1",
      props: { "data-passthrough": "" },
      content: "g1",
    });
    expect(cards[1]?.key).toBe("a");
  });

  it("nests a group's rows, and the button for more of them, as deep as its heading", () => {
    const kit = recordingKit();
    const levels = [
      { key: "team", value: "Core", label: "Core" },
      { key: "status", value: "active", label: "active" },
    ];
    const cards = slots(
      {
        grouping: {
          entries: [
            { kind: "group", key: "g1", level: 0 },
            { kind: "group", key: "g2", level: 1 },
            {
              kind: "row",
              key: "a",
              row: ROWS[0]!,
              index: 0,
              group: { id: "g2", label: "Core / active", levels },
            },
            { kind: "groupMore", key: "more", scope: "rows", level: 2 },
            { kind: "groupMore", key: "groups", scope: "groups", level: 0 },
          ] as unknown as NonNullable<
            MobileCardListProps<Row>["grouping"]
          >["entries"],
          collapsed: { toggle: vi.fn() },
          showMore: vi.fn(),
        },
      },
      kit
    );
    const at = (key: string) => cards.find((card) => card.key === key)?.level;
    expect([at("g1"), at("g2"), at("more"), at("groups")]).toEqual([
      0, 1, 1, 0,
    ]);
    expect(kit.entries[0]?.level).toBe(1);
    expect(kit.entries[0]?.itemProps.style.marginInlineStart).toBe("1.25rem");
  });
});

describe("a card list laid out in lines", () => {
  const GROUPED = {
    entries: [
      {
        kind: "group",
        key: "g1",
        label: "All",
        level: 0,
        leafIds: ["a", "b"],
        collapsed: false,
      },
      { kind: "row", key: "a", row: ROWS[0]!, index: 0 },
      { kind: "row", key: "b", row: ROWS[1]!, index: 1 },
    ] as unknown as NonNullable<
      MobileCardListProps<Row>["grouping"]
    >["entries"],
    collapsed: { toggle: vi.fn() },
    showMore: vi.fn(),
  };

  it("measures a line by its first card, which says which line it is", () => {
    const items = [{ key: "a" }, { key: "b" }];
    const measureElement = cardLineMeasure(
      vi.fn(),
      planCardLines(items, 2),
      items
    );
    const kit = recordingKit();
    slots({ measureElement }, kit);
    expect(kit.entries[0]?.itemProps).toMatchObject({
      ref: measureElement,
      "data-card-line": 0,
      "data-index": 0,
    });
    expect(kit.entries[1]?.itemProps.ref).toBeUndefined();
    expect(kit.entries[1]?.itemProps["data-card-line"]).toBeUndefined();
    expect(kit.entries[1]?.itemProps["data-index"]).toBe(1);
  });

  it("measures every card of a list that is not windowed by lines", () => {
    const measureElement = vi.fn();
    const kit = recordingKit();
    slots({ measureElement }, kit);
    for (const entry of kit.entries) {
      expect(entry.itemProps.ref).toBe(measureElement);
      expect(entry.itemProps["data-card-line"]).toBeUndefined();
    }
  });

  it("measures a group heading as a line of its own, and its cards by their line", () => {
    const items = [{ key: "g1", full: true }, { key: "a" }, { key: "b" }];
    const measureElement = cardLineMeasure(
      vi.fn(),
      planCardLines(items, 2),
      items
    );
    const kit = recordingKit();
    const cards = slots({ grouping: GROUPED, measureElement }, kit);
    expect(cards[0]).toMatchObject({
      key: "g1",
      fullLine: true,
      line: 0,
      measure: measureElement,
    });
    expect(kit.entries[0]?.itemProps["data-card-line"]).toBe(1);
    expect(kit.entries[1]?.itemProps.ref).toBeUndefined();
  });

  it("leaves a group heading unmeasured when the window counts cards", () => {
    const cards = slots(
      { grouping: GROUPED, measureElement: vi.fn() },
      recordingKit()
    );
    expect(cards[0]?.fullLine).toBe(true);
    expect(cards[0]?.measure).toBeUndefined();
    expect(cards[0]?.line).toBeUndefined();
  });

  it("gives an open card and an extra row a whole line", () => {
    const kit = recordingKit();
    const expansion = {
      isExpanded: (id: string) => id === "b",
      toggle: vi.fn(),
    } as unknown as MobileCardListProps<Row>["expansion"];
    const cards = slots(
      {
        expansion,
        renderRowDetail: () => "detail",
        extraRows: [{ key: "sep", kind: "separator", beforeRowId: "b" }],
        assembly: { insertExtraRows },
      },
      kit
    );
    expect(cards.find((card) => card.key === "sep")?.fullLine).toBe(true);
    expect(kit.entries[0]?.itemProps.style.gridColumn).toBeUndefined();
    expect(kit.entries[1]?.itemProps.style.gridColumn).toBe("1 / -1");
  });

  it("starts a line with the first card after the pinned ones, and the first below", () => {
    const kit = recordingKit();
    const [a, b] = ROWS as [Row, Row];
    const c: Row = { id: "c", name: "Cy" };
    const d: Row = { id: "d", name: "Dee" };
    slots(
      {
        rows: [a, b, c, d],
        pinnedTopRows: [a],
        pinnedBottomRows: [d],
      },
      kit
    );
    const startOf = (id: string) =>
      kit.entries.find((entry) => entry.key === id)?.itemProps.style
        .gridColumnStart;
    expect(startOf("a")).toBeUndefined();
    expect(startOf("b")).toBe("1");
    expect(startOf("c")).toBeUndefined();
    expect(startOf("d")).toBe("1");
  });

  it("places no card by hand in a list with nothing pinned", () => {
    const kit = recordingKit();
    slots({}, kit);
    for (const entry of kit.entries) {
      expect(entry.itemProps.style.gridColumnStart).toBeUndefined();
      expect(entry.itemProps.style.gridColumn).toBeUndefined();
    }
  });
});

describe("mobileCardPropsEqual", () => {
  type Props = MobileCardBodyProps<Row> & { compact: boolean };
  const equal = mobileCardPropsEqual<Row, Props>(["compact"]);
  const base = { row: ROWS[0], compact: false } as unknown as Props;

  it("compares the shared inputs and the kit's own", () => {
    expect(equal(base, { ...base })).toBe(true);
    expect(equal(base, { ...base, compact: true })).toBe(false);
    expect(equal(base, { ...base, renderCard: () => null })).toBe(false);
  });

  it("ignores the fingerprinted inputs", () => {
    expect(equal(base, { ...base, editing: {} as Props["editing"] })).toBe(
      true
    );
  });
});
