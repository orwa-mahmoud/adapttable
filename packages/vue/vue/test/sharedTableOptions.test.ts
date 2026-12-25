import {
  ACTIVE_FILTER_CHIPS,
  FILTER_HEADER,
  slotRender,
} from "@adapttable/core/binding";
import { afterEach, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";

import { cards } from "../src/features/cards";
import { extendFeature } from "../src/features/tableFeature";
import { FILTERS_PANEL } from "../src/features/toolbarEntries";
import { filters, type FiltersOptions } from "../src/filters";
import { headerFilters } from "../src/header-filters";
import {
  DataTableSurfaceChrome,
  type DataTableSurfaceSlots,
} from "../src/layout/dataTableSurfaceChrome";
import {
  filterViewKey,
  headerFilterModelKey,
} from "../src/layout/modelChannels";
import type {
  DataTableProps,
  DataTableSlots,
} from "../src/tableAdapterContracts";
import {
  useDataTableShell,
  type UseDataTableShellResult,
} from "../src/useDataTableShell";
import { noControls } from "./fixtures/plainControls";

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
  controls: noControls(),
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

const teamFilter = (options?: FiltersOptions) =>
  extendFeature(filters<Row>([{ key: "team", type: "text" }], options), [
    slotRender(FILTERS_PANEL, () => null),
    slotRender(ACTIVE_FILTER_CHIPS, () => null),
  ]);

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
    features: [cards()],
    sortByOptions: [{ value: "team", label: "By team" }],
  });
  expect(own.host.querySelector("kit-select")?.textContent).toContain(
    "By team"
  );
  const none = await mount({ features: [cards()] });
  expect(
    none.host.querySelector('[data-adapttable-part="sort-select"]')
  ).toBeNull();
});

it("draws the app's chips and chip labels with the filter chips", async () => {
  const onRemove = vi.fn();
  const { shell } = await mount({
    features: [
      teamFilter({
        filterLabels: { team: (value) => `Squad ${String(value)}` },
        extraChips: [{ key: "mine", label: "Only mine", onRemove }],
      }),
    ],
  });
  shell.source.value.setExtra("team", "Web");
  await nextTick();
  const model = shell.state.get(filterViewKey<Row>()).value;
  expect(model?.chips?.map((chip) => chip.label)).toEqual([
    "Squad Web",
    "Only mine",
  ]);
  expect(model?.count).toBe(2);
  model?.chips?.[1]?.onRemove();
  expect(onRemove).toHaveBeenCalledOnce();
});

it("closes a column's filter on a choice when told to", async () => {
  const close = async (closeOnSelect?: boolean) => {
    const { shell } = await mount({
      features: [
        teamFilter(),
        extendFeature(headerFilters({ closeOnSelect }), [
          slotRender(FILTER_HEADER, () => null),
        ]),
      ],
    });
    return shell.state
      .get(headerFilterModelKey<Row>())
      .value?.controls.get("team")?.closeOnSelect;
  };
  expect(await close(true)).toBe(true);
  expect(await close()).toBe(false);
});

it("puts the app's controls at both ends of the toolbar", async () => {
  const { host } = await mount(
    {},
    {
      toolbarStart: () => h("app-back"),
      toolbarEnd: () => h("app-help"),
    }
  );
  const toolbar = host.querySelector('[data-adapttable-part="toolbar"]');
  expect(toolbar?.firstElementChild?.localName).toBe("app-back");
  expect(toolbar?.lastElementChild?.localName).toBe("app-help");
});
