/**
 * A windowed body builds row models for the rows it draws. Every row of the
 * data still has a key (focus, Find, selection and scroll-to read the full
 * inventory), but row attributes, styles and cells are built per drawn row,
 * and only for the surface the reader is on.
 */
import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";

import { afterEach, expect, it, vi } from "vitest";
import { effectScope, nextTick } from "vue";

import { cards } from "../src/features/cards";
import { rowAppearance } from "../src/features/headlessFactories";
import { tree } from "../src/features/tree";
import type { TableBodySlot, TableRowModel } from "../src/layout/tableModels";
import { virtualize, windowBodySlots } from "../src/specialized/virtualize";
import { useDataTableShell } from "../src/useDataTableShell";

interface Row {
  readonly id: string;
  readonly [key: string]: string | number;
}

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

async function settle() {
  await nextTick();
  await nextTick();
}

function scrollBox() {
  const root = document.createElement("div");
  const box = document.createElement("div");
  box.dataset.adapttablePart = "scroll-box";
  root.append(box);
  document.body.append(root);
  Object.defineProperties(box, {
    offsetHeight: { configurable: true, value: 400 },
    offsetWidth: { configurable: true, value: 800 },
  });
  vi.spyOn(box, "getBoundingClientRect").mockReturnValue({
    top: 0,
    left: 0,
    right: 800,
    bottom: 400,
    width: 800,
    height: 400,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
  return { root, box };
}

const drawnRows = (slots: readonly TableBodySlot<Row>[] | undefined) =>
  (slots ?? []).flatMap((slot): TableRowModel<Row>[] =>
    slot.kind === "row" ? [slot.wiring] : []
  );

it("builds row models only for the drawn rows of the active surface", async () => {
  const { root, box } = scrollBox();
  const columns = Array.from({ length: 20 }, (_, index) => ({
    key: `c${index}`,
  }));
  const data: Row[] = Array.from({ length: 10_000 }, (_, index) => {
    const row: Record<string, string | number> = { id: String(index) };
    for (let column = 0; column < 20; column++)
      row[`c${column}`] = index + column;
    return row as Row;
  });
  const rowStyle = vi.fn(() => ({}));
  const rowKey = vi.fn((row: Row) => row.id);
  const scope = effectScope();
  try {
    const shell = scope.run(() =>
      useDataTableShell({
        data,
        columns,
        rowKey,
        urlSync: false,
        defaults: { limit: data.length },
        paginationMode: "infinite",
        features: [
          rowAppearance<Row>({ rowStyle }),
          virtualize({ maxHeight: 400, estimateRowSize: 40 }),
        ],
      })
    )!;
    shell.setSurface({ rootElement: () => root, scrollElement: () => box });
    await settle();
    const drawn = drawnRows(shell.desktop.value.bodySlots);
    expect(drawn.length).toBeGreaterThan(0);
    expect(drawn.length).toBeLessThan(60);
    // Drawing reads each drawn row's attributes.
    expect(drawn.map((row) => row.attrs)).toHaveLength(drawn.length);
    // A row style per drawn row, on the desktop surface only.
    expect(rowStyle.mock.calls.length).toBeLessThanOrEqual(drawn.length * 2);
    // Keys for the inventory stay linear in the data: a few per row.
    expect(rowKey.mock.calls.length).toBeLessThanOrEqual(data.length * 4);
  } finally {
    scope.stop();
  }
});

it("hands back the rows a scroll step leaves in place", async () => {
  const { root, box } = scrollBox();
  const data: Row[] = Array.from({ length: 5000 }, (_, index) => ({
    id: String(index),
  }));
  const scope = effectScope();
  try {
    const shell = scope.run(() =>
      useDataTableShell({
        data,
        columns: [{ key: "id" }],
        rowKey: (row: Row) => row.id,
        urlSync: false,
        defaults: { limit: data.length },
        paginationMode: "infinite",
        features: [virtualize({ maxHeight: 400, estimateRowSize: 40 })],
      })
    )!;
    shell.setSurface({ rootElement: () => root, scrollElement: () => box });
    await settle();
    const before = new Map(
      drawnRows(shell.desktop.value.bodySlots).map((row) => [row.key, row])
    );
    expect(before.size).toBeGreaterThan(0);

    box.scrollTop = 240;
    box.dispatchEvent(new Event("scroll"));
    await settle();

    const after = drawnRows(shell.desktop.value.bodySlots);
    const stayed = after.filter((row) => before.has(row.key));
    expect(stayed.length).toBeGreaterThan(0);
    expect(after.length).toBeGreaterThan(stayed.length);
    for (const row of stayed) expect(row).toBe(before.get(row.key));
    // A kept row still says where it is and carries its measuring ref.
    expect(stayed[0]?.attrs["data-index"]).toBe(Number(stayed[0]?.key));
    expect(typeof stayed[0]?.attrs.ref).toBe("function");
  } finally {
    scope.stop();
  }
});

it("hands back the rows a scroll step leaves in place while columns are windowed too", async () => {
  const { root, box } = scrollBox();
  Object.defineProperty(box, "clientWidth", { value: 800 });
  const columns = Array.from({ length: 40 }, (_, index) => ({
    key: `c${index}`,
    width: 120,
  }));
  const data: Row[] = Array.from({ length: 5000 }, (_, index) => ({
    id: String(index),
  }));
  const scope = effectScope();
  try {
    const shell = scope.run(() =>
      useDataTableShell({
        data,
        columns,
        rowKey: (row: Row) => row.id,
        urlSync: false,
        defaults: { limit: data.length },
        paginationMode: "infinite",
        features: [
          virtualize({
            maxHeight: 400,
            estimateRowSize: 40,
            virtualizeColumns: true,
          }),
        ],
      })
    )!;
    shell.setSurface({ rootElement: () => root, scrollElement: () => box });
    await settle();
    const drawn = drawnRows(shell.desktop.value.bodySlots);
    const before = new Map(drawn.map((row) => [row.key, row]));
    expect(drawn[0]?.cells.length).toBeLessThan(columns.length);

    box.scrollTop = 240;
    box.dispatchEvent(new Event("scroll"));
    await settle();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await settle();

    const stayed = drawnRows(shell.desktop.value.bodySlots).filter((row) =>
      before.has(row.key)
    );
    expect(stayed.length).toBeGreaterThan(0);
    for (const row of stayed) expect(row).toBe(before.get(row.key));

    box.scrollLeft = 1800;
    box.dispatchEvent(new Event("scroll"));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await settle();
    const moved = drawnRows(shell.desktop.value.bodySlots)[0];
    expect(moved?.cells[0]?.key).not.toBe(stayed[0]?.cells[0]?.key);
  } finally {
    scope.stop();
  }
});

it("surfaces an error thrown while a drawn row is measured", async () => {
  const { root, box } = scrollBox();
  const data: Row[] = [{ id: "a" }, { id: "b" }];
  const scope = effectScope();
  const raised: unknown[] = [];
  const listeners = process.listeners("unhandledRejection");
  process.removeAllListeners("unhandledRejection");
  process.on("unhandledRejection", (reason) => raised.push(reason));
  try {
    const shell = scope.run(() =>
      useDataTableShell({
        data,
        columns: [{ key: "id" }],
        rowKey: (row: Row) => row.id,
        urlSync: false,
        paginationMode: "infinite",
        features: [virtualize({ maxHeight: 400, estimateRowSize: 40 })],
      })
    )!;
    shell.setSurface({ rootElement: () => root, scrollElement: () => box });
    await settle();
    const failure = new Error("measuring failed");
    const element = document.createElement("tr");
    vi.spyOn(element, "getBoundingClientRect").mockImplementation(() => {
      throw failure;
    });
    const attach = drawnRows(shell.desktop.value.bodySlots)[0]!.attrs.ref as (
      element: Element
    ) => void;
    attach(element);
    await settle();
    await new Promise((resolve) => setTimeout(resolve));
    expect(raised).toEqual([failure]);
  } finally {
    scope.stop();
    process.removeAllListeners("unhandledRejection");
    for (const listener of listeners)
      process.on("unhandledRejection", listener);
  }
});

it("numbers a windowed tree's rows in the order they are drawn", async () => {
  const { root, box } = scrollBox();
  // The two roots come first in the data; the first one's children are drawn
  // between them.
  const data: Row[] = [
    "a",
    "b",
    ...Array.from({ length: 5 }, (_, i) => `a${i}`),
  ].map((id) => ({ id, parent: id.length > 1 ? "a" : "" }));
  const scope = effectScope();
  try {
    const shell = scope.run(() =>
      useDataTableShell({
        data,
        columns: [{ key: "id" }],
        rowKey: (row: Row) => row.id,
        urlSync: false,
        defaults: { limit: data.length },
        paginationMode: "infinite",
        features: [
          tree<Row>({
            getParentId: (row) => String(row.parent) || undefined,
            defaultExpandedIds: ["a"],
          }),
          virtualize({ maxHeight: 400, estimateRowSize: 40 }),
        ],
      })
    )!;
    shell.setSurface({ rootElement: () => root, scrollElement: () => box });
    await settle();
    expect(
      drawnRows(shell.desktop.value.bodySlots).map((row) => [
        row.key,
        row.attrs["aria-rowindex"],
      ])
    ).toEqual(
      ["a", "a0", "a1", "a2", "a3", "a4", "b"].map((id, i) => [id, i + 1])
    );
  } finally {
    scope.stop();
  }
});

it("loads the next page once the last loaded row is drawn", async () => {
  const { root, box } = scrollBox();
  const scope = effectScope();
  try {
    const shell = scope.run(() =>
      useDataTableShell({
        data: Array.from({ length: 100 }, (_, index) => ({
          id: String(index),
        })),
        columns: [{ key: "id" }],
        rowKey: (row: Row) => row.id,
        urlSync: false,
        defaults: { limit: 30 },
        paginationMode: "infinite",
        features: [virtualize({ maxHeight: 400, estimateRowSize: 40 })],
      })
    )!;
    shell.setSurface({ rootElement: () => root, scrollElement: () => box });
    await settle();
    expect(shell.bodyWindow.value?.logicalRows).toHaveLength(30);

    box.scrollTop = 800;
    box.dispatchEvent(new Event("scroll"));
    await settle();
    expect(shell.bodyWindow.value?.logicalRows).toHaveLength(60);
    // The new rows wait below: one end asks for one page.
    await settle();
    expect(shell.bodyWindow.value?.logicalRows).toHaveLength(60);
  } finally {
    scope.stop();
  }
});

it("scrolls a phone's list to a card that is not drawn yet", async () => {
  const { root, box } = scrollBox();
  Object.defineProperties(box, {
    clientHeight: { value: 400 },
    scrollHeight: { value: 20_000 },
  });
  box.scrollTo = (options?: ScrollToOptions | number) => {
    if (typeof options !== "object") return;
    box.scrollTop = options.top ?? 0;
    box.dispatchEvent(new Event("scroll"));
  };
  const scope = effectScope();
  try {
    const shell = scope.run(() =>
      useDataTableShell({
        data: Array.from({ length: 200 }, (_, index) => ({
          id: String(index),
        })),
        columns: [{ key: "id" }],
        rowKey: (row: Row) => row.id,
        urlSync: false,
        forceMobile: true,
        defaults: { limit: 200 },
        paginationMode: "infinite",
        features: [
          cards(),
          virtualize({ maxHeight: 400, estimateCardSize: 100 }),
        ],
      })
    )!;
    shell.setSurface({ rootElement: () => root, scrollElement: () => box });
    await settle();
    const drawn = () =>
      drawnRows(shell.mobile.value.bodySlots).map((row) => row.key);
    expect(drawn()).toContain("0");
    expect(drawn()).not.toContain("150");
    shell.bodyWindow.value?.scrollToRow("150");
    await vi.waitFor(() => expect(drawn()).toContain("150"));
    expect(drawn()).not.toContain("0");
  } finally {
    scope.stop();
  }
});

it("lets go of the rows that are not drawn", async () => {
  setFlagsFromString("--expose_gc");
  const collect = runInNewContext("gc") as () => void;
  /** Draws two rows of a long list, and forgets the list. */
  function drawTwo() {
    const slots = Array.from({ length: 500 }, (_, index) => {
      const key = String(index);
      return {
        kind: "row",
        key,
        wiring: { key, row: { id: key }, index, attrs: {}, cells: [] },
      } satisfies TableBodySlot<Row>;
    });
    const drawn = drawnRows(
      windowBodySlots<Row>(
        slots,
        { enabled: true, indices: [0, 1], paddingTop: 0, paddingBottom: 9960 },
        1,
        () => undefined,
        undefined,
        (row, place) => ({ "aria-rowindex": place ?? row.index })
      )
    );
    return { drawn, last: new WeakRef(slots[499]!.wiring) };
  }
  const { drawn, last } = drawTwo();
  // The list goes once nothing on the page holds it, so a sort or a new page
  // does not leave the rows it replaced behind.
  await vi.waitFor(() => {
    collect();
    // Compared outside `expect`, whose failure would itself hold the row.
    if (last.deref()) throw new Error("A row that is not drawn is still held");
  });
  expect(drawn.map((row) => row.attrs["aria-rowindex"])).toEqual([0, 1]);
});
