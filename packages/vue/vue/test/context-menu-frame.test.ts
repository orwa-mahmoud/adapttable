import { slotRender } from "@adapttable/core/binding";
import { afterEach, expect, it, vi } from "vitest";
import { createApp, nextTick, shallowRef } from "vue";

import {
  CONTEXT_MENU_CONTROL,
  CONTEXT_MENU_MODEL,
} from "../src/actions/contracts";
import { contextMenu } from "../src/context-menu";
import { extendFeature, type TableFeature } from "../src/features/tableFeature";
import { FILL_HANDLE_CONTROL } from "../src/navigation/contracts";
import { cellNavigation } from "../src/navigation/features";
import {
  useDataTableShell,
  type UseDataTableShellOptions,
} from "../src/useDataTableShell";

interface Row {
  id: string;
  name: string;
}

function menuSlot(): TableFeature<Row> {
  return {
    id: "context-menu-slot",
    renders: [slotRender(CONTEXT_MENU_CONTROL, () => null)],
  };
}

it("opens a context menu without re-entering the shell frame", async () => {
  const host = document.createElement("div");
  host.innerHTML =
    '<div data-adapttable-part="row" data-row-id="a"><span data-adapttable-part="cell" data-column-key="name">Ada</span></div>';
  host.setAttribute("data-adapttable-part", "root");
  document.body.append(host);
  let shell: ReturnType<typeof useDataTableShell<Row>> | undefined;
  const app = createApp({
    setup() {
      shell = useDataTableShell({
        data: [{ id: "a", name: "Ada" }],
        columns: [{ key: "name" }],
        rowKey: (row) => row.id,
        features: [contextMenu<Row>(), menuSlot()],
      });
      shell.setSurface({
        rootElement: () => host,
        scrollElement: () => host,
      });
      return () => null;
    },
  });
  const mountPoint = document.createElement("div");
  document.body.append(mountPoint);
  app.mount(mountPoint);
  await nextTick();
  host.querySelector("[data-column-key=name]")?.dispatchEvent(
    new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
      clientX: 4,
      clientY: 6,
    })
  );
  await nextTick();
  expect(shell).toBeDefined();
  const view = shell?.runtime.view();
  const model = shell?.state.get(CONTEXT_MENU_MODEL).value;
  expect(view?.contextMenu?.entries?.length ?? 0).toBeGreaterThan(0);
  expect(model?.items.length).toBeGreaterThan(0);
  expect(model?.items.some((item) => item.label.length > 0)).toBe(true);
  app.unmount();
  host.remove();
  mountPoint.remove();
});

it("runs header and cell menu actions while the menu is open", async () => {
  const host = document.createElement("div");
  host.innerHTML =
    '<div data-adapttable-part="header-cell" data-column-key="name">Name</div><div data-adapttable-part="row" data-row-id="a"><span data-adapttable-part="cell" data-column-key="name">Ada</span></div>';
  host.setAttribute("data-adapttable-part", "root");
  document.body.append(host);
  const onFilter = vi.fn();
  let shell: ReturnType<typeof useDataTableShell<Row>> | undefined;
  const app = createApp({
    setup() {
      shell = useDataTableShell({
        data: [{ id: "a", name: "Ada" }],
        columns: [
          {
            key: "name",
            sortable: true,
            filter: true,
            accessor: (row: Row) => row.name,
          },
        ],
        rowKey: (row) => row.id,
        features: [contextMenu<Row>({ onFilter }), menuSlot()],
      });
      shell.setSurface({
        rootElement: () => host,
        scrollElement: () => host,
      });
      return () => null;
    },
  });
  const mountPoint = document.createElement("div");
  document.body.append(mountPoint);
  app.mount(mountPoint);
  await nextTick();
  const open = (selector: string) => {
    host.querySelector(selector)?.dispatchEvent(
      new MouseEvent("contextmenu", {
        bubbles: true,
        cancelable: true,
        clientX: 4,
        clientY: 6,
      })
    );
  };
  open('[data-adapttable-part="cell"]');
  await nextTick();
  for (const item of shell?.state.get(CONTEXT_MENU_MODEL).value?.items ?? []) {
    item.onSelect();
  }
  open('[data-adapttable-part="header-cell"]');
  await nextTick();
  const headerItems = shell?.state.get(CONTEXT_MENU_MODEL).value?.items ?? [];
  expect(headerItems.map((item) => item.key)).toEqual(
    expect.arrayContaining(["sort-asc", "filter", "pin", "hide"])
  );
  for (const item of headerItems) item.onSelect();
  expect(onFilter).toHaveBeenCalledWith("name");
  app.unmount();
  host.remove();
  mountPoint.remove();
});

const stops: (() => void)[] = [];
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
});

/** A table of one column and its menu, opened by a right-click. */
async function menuTable(options: Partial<UseDataTableShellOptions<Row>>) {
  const host = document.createElement("div");
  host.innerHTML =
    '<div data-adapttable-part="header-cell" data-column-key="name">Name</div><div data-adapttable-part="row" data-row-id="a"><span data-adapttable-part="cell" data-column-key="name">Ada</span></div>';
  host.setAttribute("data-adapttable-part", "root");
  const mountPoint = document.createElement("div");
  document.body.append(host, mountPoint);
  const current = shallowRef(options);
  let shell: ReturnType<typeof useDataTableShell<Row>> | undefined;
  const app = createApp({
    setup() {
      shell = useDataTableShell<Row>(() => ({
        data: [{ id: "a", name: "Ada" }],
        columns: [{ key: "name", sortable: true }],
        rowKey: (row) => row.id,
        urlSync: false,
        features: [contextMenu<Row>(), menuSlot()],
        ...current.value,
      }));
      shell.setSurface({
        rootElement: () => host,
        scrollElement: () => host,
      });
      return () => null;
    },
  });
  app.mount(mountPoint);
  stops.push(() => {
    app.unmount();
    host.remove();
    mountPoint.remove();
  });
  await nextTick();
  if (!shell) throw new Error("The table did not mount");
  const table = shell;
  const menu = () => table.state.get(CONTEXT_MENU_MODEL).value;
  return {
    table,
    menu,
    async change(next: Partial<UseDataTableShellOptions<Row>>) {
      current.value = { ...current.value, ...next };
      await nextTick();
    },
    async open(part: "cell" | "header-cell") {
      const event = new MouseEvent("contextmenu", {
        bubbles: true,
        cancelable: true,
      });
      host
        .querySelector(`[data-adapttable-part="${part}"]`)
        ?.dispatchEvent(event);
      await nextTick();
      return event.defaultPrevented;
    },
    async pick(key: string) {
      const item = menu()?.items.find((entry) => entry.key === key);
      if (!item) throw new Error(`The menu has no ${key}`);
      item.onSelect();
      await nextTick();
    },
  };
}

it("sorts, pins, lets go of and hides the column its header menu is opened on", async () => {
  const { table, menu, open, pick } = await menuTable({});
  await open("header-cell");
  await pick("sort-desc");
  expect(table.source.value).toMatchObject({
    sortLevels: [{ key: "name", dir: "desc" }],
  });
  expect(menu()?.items.find((item) => item.key === "sort-desc")?.disabled).toBe(
    true
  );
  const pinned = () => table.table.layout.value.state.pinned;
  await pick("pin");
  expect(pinned()).toEqual({ name: "start" });
  await pick("pin");
  expect(pinned()).toEqual({});
  await pick("hide");
  expect(table.table.layout.value.state.hidden).toEqual(["name"]);
});

it("closes its menu when the row under it leaves the table", async () => {
  const { menu, open, change } = await menuTable({});
  await open("cell");
  expect(menu()?.at).not.toBeNull();
  await change({ data: [] });
  expect(menu()?.at).toBeNull();
  expect(menu()?.items).toEqual([]);
});

it("closes its menu when it is turned off, and leaves the browser's own", async () => {
  const { menu, open, change } = await menuTable({});
  expect(await open("cell")).toBe(true);
  await change({ features: [contextMenu<Row>(false), menuSlot()] });
  expect(menu()?.at ?? null).toBeNull();
  expect(await open("cell")).toBe(false);
});

it("copies the cell under the pointer, and cuts it only for a host that takes cuts", async () => {
  const writeText = vi.fn(() => Promise.resolve());
  const before = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
  stops.push(() => {
    if (before) Object.defineProperty(navigator, "clipboard", before);
    else Reflect.deleteProperty(navigator, "clipboard");
  });
  const plain = await menuTable({});
  await plain.open("cell");
  expect(plain.menu()?.items.map((item) => item.key)).not.toContain("cut");
  await plain.pick("copy");
  await vi.waitFor(() => expect(writeText).toHaveBeenCalledWith("Ada"));

  const onCut = vi.fn();
  const cutting = await menuTable({
    features: [
      extendFeature(cellNavigation({ onCut }), [
        slotRender(FILL_HANDLE_CONTROL, () => null),
      ]),
      contextMenu<Row>(),
      menuSlot(),
    ],
  });
  await cutting.open("cell");
  await cutting.pick("copy");
  expect(onCut).not.toHaveBeenCalled();
  await cutting.pick("cut");
  const cell = { row: 0, col: 0 };
  await vi.waitFor(() =>
    expect(onCut).toHaveBeenCalledExactlyOnceWith({
      anchor: cell,
      head: cell,
    })
  );
  expect(writeText).toHaveBeenLastCalledWith("Ada");
});
