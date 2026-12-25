import { afterEach, expect, it, vi } from "vitest";
import { createApp, h, nextTick, type Ref, shallowRef } from "vue";

import type { ColumnDef } from "../src/columnDef";
import { cards } from "../src/features/cards";
import { MobileCardsChrome } from "../src/layout/cardsChrome";
import { DesktopTableChrome } from "../src/layout/tableChrome";
import {
  useDataTableShell,
  type UseDataTableShellResult,
} from "../src/useDataTableShell";

interface Row {
  id: string;
  name: string;
  team: string;
  note: string;
}
const data: readonly Row[] = [
  { id: "one", name: "Ada", team: "Core", note: "First" },
];
const columns: readonly ColumnDef<Row>[] = [
  { key: "name", width: 200 },
  { key: "team", width: 160, responsivePriority: 1 },
  { key: "note", width: 240, responsivePriority: 2 },
];
const releases: (() => void)[] = [];
afterEach(() => {
  for (const release of releases.splice(0)) release();
  vi.unstubAllGlobals();
});

/** A table in a box whose width the test sets. */
function tableInBox(start: number, declared = columns) {
  let width = start;
  const watching = new Map<Element, () => void>();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      readonly #run: () => void;
      readonly #seen: Element[] = [];
      constructor(run: () => void) {
        this.#run = run;
      }
      observe(element: Element) {
        this.#seen.push(element);
        watching.set(element, this.#run);
      }
      unobserve(element: Element) {
        watching.delete(element);
      }
      disconnect() {
        for (const element of this.#seen) watching.delete(element);
      }
    }
  );
  const forceMobile: Ref<boolean> = shallowRef(false);
  const element = document.createElement("div");
  document.body.append(element);
  let shell: UseDataTableShellResult<Row> | undefined;
  const app = createApp({
    setup() {
      const table = useDataTableShell<Row>({
        data,
        columns: declared,
        rowKey: (row) => row.id,
        features: [cards()],
        forceMobile,
        urlSync: false,
      });
      shell = table;
      const slots = { SortButton: () => null, SelectionCheckbox: () => null };
      return () =>
        h(
          "div",
          {
            "data-adapttable-part": "scroll-box",
            ref: (node: unknown) => {
              if (node instanceof HTMLElement)
                Object.defineProperty(node, "clientWidth", {
                  configurable: true,
                  get: () => width,
                });
            },
          },
          forceMobile.value
            ? [MobileCardsChrome({ model: table.mobile.value, slots })]
            : [DesktopTableChrome({ model: table.desktop.value, slots })]
        );
    },
  });
  app.mount(element);
  releases.push(() => {
    app.unmount();
    element.remove();
  });
  return {
    element,
    features: [cards()],
    forceMobile,
    watching,
    table: () => {
      if (!shell) throw new Error("The table is not set up");
      return shell.table;
    },
    headers: () =>
      [...element.querySelectorAll("th[data-column-key]")].map((cell) =>
        cell.getAttribute("data-column-key")
      ),
    resize: async (next: number) => {
      width = next;
      for (const run of new Set(watching.values())) run();
      await nextTick();
    },
  };
}

it("gives up columns by priority as the table narrows, and takes them back", async () => {
  const view = tableInBox(600);
  await nextTick();
  expect(view.headers()).toEqual(["name", "team", "note"]);
  await view.resize(599);
  expect(view.headers()).toEqual(["name", "team"]);
  await view.resize(100);
  expect(view.headers()).toEqual(["name"]);
  // It is a fact about the width: the reader's own layout still has them.
  expect(
    view.table().arrangedColumns.value.map((column) => column.key)
  ).toEqual(["name", "team", "note"]);
  expect(view.table().layout.value.state.hidden).toEqual([]);
  await view.resize(800);
  expect(view.headers()).toEqual(["name", "team", "note"]);
});

it("keeps every field on the cards", async () => {
  const view = tableInBox(100);
  await nextTick();
  expect(view.headers()).toEqual(["name"]);
  view.forceMobile.value = true;
  await nextTick();
  expect(view.element.querySelectorAll("dd")).toHaveLength(3);
});

it("does not measure a table whose columns have no priority", async () => {
  const view = tableInBox(
    100,
    columns.map(({ key, width }) => ({ key, width }))
  );
  await nextTick();
  expect(view.headers()).toEqual(["name", "team", "note"]);
  const box = view.element.querySelector('[data-adapttable-part="scroll-box"]');
  expect(box && view.watching.has(box)).toBe(false);
});
