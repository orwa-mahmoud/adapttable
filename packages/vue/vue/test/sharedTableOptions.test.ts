import { afterEach, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";

import {
  DataTableSurfaceChrome,
  type DataTableSurfaceSlots,
} from "../src/layout/dataTableSurfaceChrome";
import type {
  DataTableProps,
  DataTableSlots,
} from "../src/tableAdapterContracts";
import {
  useDataTableShell,
  type UseDataTableShellResult,
} from "../src/useDataTableShell";

interface Row {
  readonly id: string;
  readonly team: string;
}
const data: readonly Row[] = [
  { id: "a", team: "Core" },
  { id: "b", team: "Web" },
  { id: "c", team: "Web" },
];
const stops: (() => void)[] = [];
afterEach(() => {
  stops.splice(0).forEach((stop) => stop());
});

const paint: DataTableSurfaceSlots<Row> = {
  Search: () => h("kit-search"),
  Select: ({ options }) =>
    h("kit-select", options.map((option) => option.label).join(",")),
  Button: ({ attrs, content }) => h("button", attrs, [content]),
  Loading: () => null,
  Desktop: () => null,
  Mobile: () => null,
};

async function mount(
  options: Partial<DataTableProps<Row>>,
  content: DataTableSlots<Row> = {}
) {
  const props: DataTableProps<Row> = {
    data,
    columns: [{ key: "id", sortable: true }, { key: "team" }],
    rowKey: (row) => row.id,
    urlSync: false,
    ...options,
  };
  let shell: UseDataTableShellResult<Row> | undefined;
  const host = document.createElement("div");
  const app = createApp({
    setup() {
      const model = useDataTableShell<Row>(() => props);
      shell = model;
      return () =>
        h(DataTableSurfaceChrome<Row>, {
          model,
          options: props,
          slots: paint,
          content,
          rootRef: () => undefined,
          scrollRef: () => undefined,
        });
    },
  });
  app.mount(host);
  stops.push(() => {
    app.unmount();
  });
  if (!shell) throw new Error("Missing shell");
  await nextTick();
  return { host, shell };
}

it("tells the app which rows it holds, from the first load on", async () => {
  const onRowsChange = vi.fn();
  const { shell } = await mount({ onRowsChange });
  expect(onRowsChange).toHaveBeenCalledExactlyOnceWith(data);
  shell.source.value.setSearch("Core");
  await nextTick();
  expect(onRowsChange).toHaveBeenLastCalledWith([data[0]]);
});

it("tells the app when the pointer enters a desktop row", async () => {
  const prefetch = vi.fn();
  const { shell } = await mount({ prefetch });
  const attrs = shell.desktop.value.rows[1]?.attrs;
  (attrs?.onMouseenter as (() => void) | undefined)?.();
  expect(prefetch).toHaveBeenCalledExactlyOnceWith(data[1]);
  const plain = await mount({});
  expect(plain.shell.desktop.value.rows[1]?.attrs.onMouseenter).toBeUndefined();
});

it("offers the app's own sort choices on a desktop table too", async () => {
  const own = await mount({
    searchable: false,
    sortByOptions: [{ value: "team", label: "By team" }],
  });
  expect(own.host.querySelector("kit-select")?.textContent).toContain(
    "By team"
  );
  const none = await mount({});
  expect(none.host.querySelector('[data-adapttable-part="sort-select"]')).toBe(
    null
  );
});
