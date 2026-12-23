/**
 * Cells of a column share their attributes. A mark on one cell stays on that
 * cell, and a change to the column reaches all of them.
 */
import { afterEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h, nextTick, shallowRef } from "vue";

import type { ColumnDef } from "../src/columnDef";
import { cellSpan, columnLayout } from "../src/features/headlessFactories";
import { rowPinning } from "../src/features/rowPinning";
import type { TableFeature } from "../src/features/tableFeature";
import {
  DesktopTableChrome,
  type TableChromeSlots,
} from "../src/layout/tableChrome";
import { useDataTableShell } from "../src/useDataTableShell";

interface Row {
  id: string;
  name: string;
  team: string;
}
const rows: readonly Row[] = [
  { id: "a", name: "Ada", team: "Core" },
  { id: "b", name: "Bea", team: "Design" },
  { id: "c", name: "Cid", team: "Core" },
];
const columns: readonly ColumnDef<Row>[] = [
  { key: "name", width: 120 },
  { key: "team", width: 90 },
];
const slots: TableChromeSlots<Row> = {
  SortButton: ({ attrs, content }) => h("button", attrs, [content]),
  SelectionCheckbox: ({ attrs }) => h("input", attrs),
  RowActions: () => null,
};
const cleanup: (() => void)[] = [];
afterEach(() => {
  for (const stop of cleanup.splice(0)) stop();
});

function mountTable(features: readonly TableFeature<Row>[] = []) {
  const changed = shallowRef<string>();
  let shell: ReturnType<typeof useDataTableShell<Row>> | undefined;
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp(
    defineComponent({
      setup() {
        const made = useDataTableShell<Row>(() => ({
          data: rows,
          columns,
          rowKey: (row) => row.id,
          features: [columnLayout(), ...features],
          urlSync: false,
          forceMobile: false,
          isCellFlashing: (id: string, key: string) =>
            changed.value === `${id}:${key}`,
        }));
        shell = made;
        return () => DesktopTableChrome({ model: made.desktop.value, slots });
      },
    })
  );
  app.mount(root);
  cleanup.push(() => {
    app.unmount();
    root.remove();
  });
  if (!shell) throw new Error("The table did not mount");
  const cells = (key: string) => [
    ...root.querySelectorAll<HTMLElement>(`tbody td[data-column-key="${key}"]`),
  ];
  return { changed, cells, shell };
}

const bodies = [
  { name: "a plain body", features: [] },
  { name: "an assembled body", features: [rowPinning()] },
];

describe("a column's cells", () => {
  it.each(bodies)(
    "all follow a pin and a width, and let go of them: $name",
    async ({ features }) => {
      const { cells, shell } = mountTable(features);
      const looks = () =>
        cells("name").map((cell) => [
          cell.getAttribute("data-pinned"),
          cell.style.position,
        ]);
      const plain = looks();
      expect(plain.map(([pinned]) => pinned)).toEqual([null, null, null]);

      shell.table.layout.value.setPinned("name", "start");
      shell.table.layout.value.setWidth("name", 210);
      await nextTick();
      expect(looks()).toEqual([
        ["start", "sticky"],
        ["start", "sticky"],
        ["start", "sticky"],
      ]);
      expect(cells("name").map((cell) => cell.style.width)).toEqual([
        "210px",
        "210px",
        "210px",
      ]);
      expect(cells("team").map((cell) => cell.style.width)).toEqual([
        "90px",
        "90px",
        "90px",
      ]);

      shell.table.layout.value.setPinned("name", undefined);
      await nextTick();
      expect(
        cells("name").map((cell) => cell.getAttribute("data-pinned"))
      ).toEqual([null, null, null]);
    }
  );

  it.each(bodies)(
    "keep a mark on the one that changed: $name",
    async ({ features }) => {
      const { cells, changed } = mountTable(features);
      const marked = () =>
        cells("name").map((cell) => cell.hasAttribute("data-flash"));
      changed.value = "b:name";
      await nextTick();
      expect(marked()).toEqual([false, true, false]);
      changed.value = "c:name";
      await nextTick();
      expect(marked()).toEqual([false, false, true]);
      changed.value = undefined;
      await nextTick();
      expect(marked()).toEqual([false, false, false]);
    }
  );

  it("keep a span on the cell that spans", () => {
    const { cells } = mountTable([
      cellSpan<Row>(({ row, column }) =>
        row.id === "a" && column.key === "name" ? { colSpan: 2 } : undefined
      ),
    ]);
    expect(cells("name").map((cell) => cell.getAttribute("colspan"))).toEqual([
      "2",
      "1",
      "1",
    ]);
    expect(
      cells("name").map((cell) => cell.hasAttribute("data-cell-span"))
    ).toEqual([true, false, false]);
    expect(cells("team")).toHaveLength(2);
  });

  it("hands a host an object of its own", () => {
    const { shell, cells } = mountTable();
    const column = shell.table.columns.value[0];
    if (!column) throw new Error("No column");
    const mine = shell.table.cellAttrs(column);
    const again = shell.table.cellAttrs(column);
    expect(mine).not.toBe(again);
    expect(mine.style).not.toBe(again.style);
    mine["data-mine"] = "";
    expect(again).not.toHaveProperty("data-mine");
    expect(cells("name")[0]?.hasAttribute("data-mine")).toBe(false);
  });
});
