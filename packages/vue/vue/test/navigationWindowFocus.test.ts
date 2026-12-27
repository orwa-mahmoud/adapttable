import { afterEach, expect, it } from "vitest";
import { createApp, defineComponent, h, nextTick, shallowRef } from "vue";

import { useGridFocus } from "../src/navigation/useGridFocus";

const stops: (() => void)[] = [];
afterEach(() => stops.splice(0).forEach((stop) => stop()));
it("focuses a revealed DOM window when its logical rows and column data stay unchanged", async () => {
  const visible = shallowRef(0);
  const rows = [{ id: "first" }, { id: "last" }];
  let grid: ReturnType<typeof useGridFocus<{ id: string }>> | undefined;
  const Table = defineComponent({
    setup() {
      grid = useGridFocus({
        enabled: true,
        rows,
        rowCount: 2,
        columns: [{ key: "id" }],
        scrollToRow: () => undefined,
      });
      return () =>
        h("table", grid!.value.getGridProps(), [
          h("tbody", [
            h("tr", { key: visible.value }, [
              h(
                "td",
                grid!.value.getCellProps({ row: visible.value, col: 0 }),
                rows[visible.value]!.id
              ),
            ]),
          ]),
        ]);
    },
  });
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp(Table);
  app.mount(root);
  stops.push(() => {
    app.unmount();
    root.remove();
  });
  grid!.value.focusCell({ row: 1, col: 0 });
  await nextTick();
  expect(document.activeElement?.textContent).not.toBe("last");
  visible.value = 1;
  await nextTick();
  expect(document.activeElement).toBe(
    root.querySelector('[data-grid-cell="1:0"]')
  );
});

it("keeps one tab stop when the active row or column leaves the table", async () => {
  type Row = Record<"id" | "name", string>;
  const make = (ids: string[]): Row[] => ids.map((id) => ({ id, name: id }));
  const rows = shallowRef(make(["a", "b", "c"]));
  const columns = shallowRef<{ key: keyof Row }[]>([
    { key: "id" },
    { key: "name" },
  ]);
  const Table = defineComponent({
    setup() {
      const grid = useGridFocus<Row>(() => ({
        enabled: true,
        rows: rows.value,
        rowCount: rows.value.length,
        columns: columns.value,
      }));
      return () =>
        h("table", grid.value.getGridProps(), [
          h(
            "tbody",
            rows.value.map((row, index) =>
              h(
                "tr",
                { key: row.id },
                columns.value.map((column, col) =>
                  h(
                    "td",
                    {
                      key: column.key,
                      ...grid.value.getCellProps({ row: index, col }),
                    },
                    row[column.key]
                  )
                )
              )
            )
          ),
        ]);
    },
  });
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp(Table);
  app.mount(root);
  stops.push(() => {
    app.unmount();
    root.remove();
  });
  const tabStops = () =>
    Array.from(root.querySelectorAll('[tabindex="0"]'), (cell) =>
      cell.getAttribute("data-grid-cell")
    );
  await nextTick();
  root.querySelector<HTMLElement>('[data-grid-cell="2:1"]')!.focus();
  await nextTick();
  expect(tabStops()).toEqual(["2:1"]);
  columns.value = [{ key: "id" }];
  await nextTick();
  await nextTick();
  expect(tabStops()).toEqual(["2:0"]);
  rows.value = make(["a"]);
  await nextTick();
  await nextTick();
  expect(tabStops()).toEqual(["0:0"]);
  expect(document.activeElement?.getAttribute("data-grid-cell")).toBe("0:0");
});

it("goes on from a cell whose own link took the focus", async () => {
  const Table = defineComponent({
    setup() {
      const grid = useGridFocus({
        enabled: true,
        rows: [{ id: "a" }, { id: "b" }],
        rowCount: 2,
        columns: [{ key: "id" }],
      });
      return () =>
        h("table", grid.value.getGridProps(), [
          h(
            "tbody",
            [0, 1].map((row) =>
              h("tr", [
                h("td", grid.value.getCellProps({ row, col: 0 }), [
                  h("a", { href: "#there" }, "Open"),
                ]),
              ])
            )
          ),
        ]);
    },
  });
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp(Table);
  app.mount(root);
  stops.push(() => {
    app.unmount();
    root.remove();
  });
  await nextTick();
  root.querySelectorAll("a")[1]!.focus();
  await nextTick();
  expect([...root.querySelectorAll("td")].map((cell) => cell.tabIndex)).toEqual(
    [-1, 0]
  );
});
