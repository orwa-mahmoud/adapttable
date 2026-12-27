import {
  type CustomLayoutView,
  useTableLink,
  useViews,
  views,
} from "@adapttable/vue/features";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createApp,
  defineComponent,
  h,
  nextTick,
  type VNode,
  type VNodeChild,
} from "vue";

import { viewsTests } from "../../vue/test/kit/views";
import { DataTable, type DataTableProps } from "../src";
import { cards } from "../src/cards";
import { filters } from "../src/filters";
import { search } from "../src/search";
import { selection } from "../src/selection";
import { urlState } from "../src/url-state";
import { virtualize } from "../src/virtualize";

interface Invoice {
  id: string;
  customer: string;
  status: string;
  amount: number;
}

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const ROWS: Invoice[] = Array.from({ length: 9 }, (_, index) => ({
  id: `r${String(index)}`,
  customer: `Customer ${String(index)}`,
  status: index % 2 === 0 ? "paid" : "unpaid",
  amount: (index + 1) * 10,
}));

const COLUMNS = [
  {
    key: "customer",
    header: "Customer",
    sortable: true,
    accessor: (row: Invoice) => row.customer,
  },
  { key: "status", header: "Status", accessor: (row: Invoice) => row.status },
  {
    key: "amount",
    header: "Amount",
    sortable: true,
    accessor: (row: Invoice) => row.amount,
    formatValue: (row: Invoice) => money.format(row.amount),
  },
];

function memorySearch(initial = "") {
  let search = initial.replace(/^\?/, "");
  return {
    getSearch: () => search,
    setSearch(next: string) {
      search = next.replace(/^\?/, "");
    },
    subscribe() {
      return () => undefined;
    },
  };
}

const list = (view: CustomLayoutView<Invoice>): VNode =>
  h(
    "div",
    view.containerProps,
    view.rows.map((row, index) =>
      h("article", { key: view.rowId(row), ...view.itemProps(row, index) }, [
        h("h3", row.customer),
        h("span", { "data-testid": `amount-${view.rowId(row)}` }, [
          view.cell(row, "amount"),
        ]),
      ])
    )
  );

const LIST_MODE = {
  key: "list",
  label: "List",
  itemsPerLine: 3,
  render: list,
};

const releases: (() => void)[] = [];
afterEach(() => {
  releases.splice(0).forEach((release) => release());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function mount(setup: () => () => VNodeChild): HTMLElement {
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp(defineComponent({ setup }));
  app.mount(root);
  releases.push(() => {
    app.unmount();
    root.remove();
  });
  return root;
}

/** Waits in real time: URL writes are debounced. */
async function until(read: () => boolean, attempts = 300): Promise<void> {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    if (read()) return;
    await nextTick();
    await new Promise((done) => setTimeout(done, 10));
  }
  throw new Error("the table did not reach the expected state");
}

function item(index: number): HTMLElement {
  const found = document.querySelector<HTMLElement>(
    `[data-adapttable-item-index="${String(index)}"]`
  );
  if (!found) throw new Error(`item ${String(index)} is not rendered`);
  return found;
}

const part = (name: string) =>
  document.querySelector(`[data-adapttable-part="${name}"]`);

function key(target: HTMLElement, name: string): void {
  target.dispatchEvent(
    new KeyboardEvent("keydown", { key: name, bubbles: true })
  );
}

describe("views: modes", () => {
  it("switches modes and keeps search, filters, sort, selection and the active row", async () => {
    const adapter = memorySearch(
      "q=Customer&f_status=paid&sortBy=amount&sortDir=desc"
    );
    let modes: ReturnType<typeof useViews> | undefined;
    mount(() => {
      const link = useTableLink<Invoice>();
      modes = useViews(link);
      const table: DataTableProps<Invoice> = {
        data: ROWS,
        columns: COLUMNS,
        rowKey: (row) => row.id,
        features: [
          urlState({ adapter: adapter }),
          cards(),
          filters([{ key: "status", type: "select", options: [] }]),
          selection(),
          views<Invoice>({ modes: [LIST_MODE] }),
          link.feature,
        ],
      };
      return () => h(DataTable<Invoice>, table);
    });
    await until(() => modes?.ready === true);
    expect(modes?.modes.map((mode) => mode.key)).toEqual([
      "table",
      "cards",
      "list",
    ]);
    expect(modes?.modes.map((mode) => mode.label)).toEqual([
      "Table",
      "Cards",
      "List",
    ]);
    await until(() => document.querySelector("thead") !== null);
    const ids = () =>
      [...document.querySelectorAll("[data-row-id]")].map((row) =>
        row.getAttribute("data-row-id")
      );
    expect(ids()).toEqual(["r8", "r6", "r4", "r2", "r0"]);
    document
      .querySelector<HTMLInputElement>(
        "[data-row-id='r6'] input[type='checkbox']"
      )
      ?.click();

    modes!.mode = "cards";
    await until(() => part("cards") !== null);
    await until(() => adapter.getSearch().includes("view=cards"));

    modes!.setMode("list");
    await until(() => part("view-body") !== null);
    await until(() => adapter.getSearch().includes("view=list"));
    expect(
      [
        ...document.querySelectorAll("[data-adapttable-part='view-item'] h3"),
      ].map((node) => node.textContent)
    ).toEqual([
      "Customer 8",
      "Customer 6",
      "Customer 4",
      "Customer 2",
      "Customer 0",
    ]);
    expect(item(1).getAttribute("data-selected")).toBe("");
    item(2).click();
    await until(() => item(2).getAttribute("aria-current") === "true");
    await until(() => adapter.getSearch().includes("active=r4"));
    expect(modes?.activeRowId).toBe("r4");
    expect(part("toolbar")).not.toBeNull();
    expect(document.querySelector("thead")).toBeNull();

    modes!.setMode("table");
    await until(() => document.querySelector("thead") !== null);
    await until(() => !adapter.getSearch().includes("view="));
    const search = adapter.getSearch();
    expect(search).toContain("q=Customer");
    expect(search).toContain("f_status=paid");
    expect(search).toContain("sortBy=amount");
    expect(search).toContain("active=r4");
    expect(
      document.querySelector<HTMLInputElement>(
        "[data-row-id='r6'] input[type='checkbox']"
      )?.checked
    ).toBe(true);
  });

  it("draws the mobile cards at desktop width in cards mode, and falls back for an unknown mode", async () => {
    mount(
      () => () =>
        h(DataTable<Invoice>, {
          data: ROWS,
          columns: COLUMNS,
          rowKey: (row: Invoice) => row.id,
          features: [
            urlState({ adapter: memorySearch("view=cards") }),
            cards(),
            views<Invoice>({ modes: [LIST_MODE] }),
          ],
        })
    );
    await until(() => part("cards") !== null);
    expect(document.querySelector("thead")).toBeNull();
    releases.splice(0).forEach((release) => release());
    mount(
      () => () =>
        h(DataTable<Invoice>, {
          data: ROWS,
          columns: COLUMNS,
          rowKey: (row: Invoice) => row.id,
          features: [
            urlState({ adapter: memorySearch("view=gallery") }),
            cards(),
            views<Invoice>({ modes: [LIST_MODE] }),
          ],
        })
    );
    await until(() => document.querySelector("thead") !== null);
  });
});

describe("views: a host layout", () => {
  function host(
    adapter: ReturnType<typeof memorySearch>,
    render: (view: CustomLayoutView<Invoice>) => VNodeChild = list,
    data: readonly Invoice[] = ROWS
  ) {
    mount(
      () => () =>
        h(DataTable<Invoice>, {
          data,
          columns: COLUMNS,
          rowKey: (row: Invoice) => row.id,
          features: [
            urlState({ adapter: adapter }),
            views<Invoice>({
              defaultMode: "list",
              modes: [{ ...LIST_MODE, render }],
            }),
          ],
        })
    );
  }

  it("moves real focus as item navigation defines and sets the active row with Enter", async () => {
    const adapter = memorySearch();
    host(adapter);
    await until(() => part("view-item") !== null);
    expect(item(0).getAttribute("tabindex")).toBe("0");
    expect(item(1).getAttribute("tabindex")).toBe("-1");
    item(0).focus();
    key(item(0), "ArrowRight");
    expect(document.activeElement).toBe(item(1));
    key(item(1), "ArrowDown");
    expect(document.activeElement).toBe(item(4));
    key(item(4), "End");
    expect(document.activeElement).toBe(item(8));
    key(item(8), "Home");
    expect(document.activeElement).toBe(item(0));
    key(item(0), "Enter");
    await until(() => item(0).getAttribute("aria-current") === "true");
    await until(() => adapter.getSearch().includes("active=r0"));
  });

  it("leaves a click on a control inside an item to that control", async () => {
    host(memorySearch(), (view) =>
      h(
        "div",
        view.containerProps,
        view.rows.map((row, index) =>
          h("article", { key: row.id, ...view.itemProps(row, index) }, [
            h("button", { type: "button" }, `open ${row.id}`),
          ])
        )
      )
    );
    await until(() => part("view-item") !== null);
    document.querySelector<HTMLButtonElement>("button[type='button']")?.click();
    await nextTick();
    expect(item(0).getAttribute("aria-current")).toBeNull();
  });

  it("renders a cell exactly as the table cell does", async () => {
    host(memorySearch());
    await until(
      () => document.querySelector("[data-testid='amount-r2']") !== null
    );
    expect(
      document.querySelector("[data-testid='amount-r2']")?.textContent
    ).toBe("$30.00");
  });

  it("draws every row with no window when the table does not compose virtualize()", async () => {
    const seen: unknown[] = [];
    host(memorySearch(), (view) => {
      seen.push(view.virtual);
      return list(view);
    });
    await until(
      () =>
        document.querySelectorAll("[data-adapttable-part='view-item']")
          .length === 9
    );
    expect(seen.every((virtual) => virtual === undefined)).toBe(true);
  });

  it("draws every row with no window on a paged table, even with virtualize()", async () => {
    mount(
      () => () =>
        h(DataTable<Invoice>, {
          data: ROWS,
          columns: COLUMNS,
          rowKey: (row: Invoice) => row.id,
          paginationMode: "paged",
          features: [
            urlState({ adapter: memorySearch() }),
            virtualize(),
            views<Invoice>({ defaultMode: "list", modes: [LIST_MODE] }),
          ],
        })
    );
    await until(
      () =>
        document.querySelectorAll("[data-adapttable-part='view-item']")
          .length === 9
    );
    expect(part("view-line")).toBeNull();
  });

  it("gives the layout the empty state to draw", async () => {
    const states: { loading: boolean; empty: boolean; noResults: boolean }[] =
      [];
    host(
      memorySearch(),
      (view) => {
        states.push({
          loading: view.loading,
          empty: view.empty,
          noResults: view.noResults,
        });
        return view.empty ? h("p", "nothing here") : null;
      },
      []
    );
    await until(
      () => document.body.textContent?.includes("nothing here") === true
    );
    expect(states.at(-1)).toEqual({
      loading: false,
      empty: true,
      noResults: false,
    });
    expect(part("empty")).toBeNull();
  });
});

/** jsdom has no layout: a 400px box, 40px lines, 304px items. */
function stubLayout(lineWidth: () => number): () => void {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      const part = this.getAttribute("data-adapttable-part");
      const widths: Readonly<Record<string, number>> = {
        "view-item": 304,
        "view-line": lineWidth(),
      };
      const width = widths[part ?? ""] ?? 960;
      const height = part === "scroll-box" ? 400 : 40;
      return {
        width,
        height,
        top: 0,
        left: 0,
        right: width,
        bottom: height,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      };
    }
  );
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
    function (this: HTMLElement) {
      return this.getAttribute("data-adapttable-part") === "scroll-box"
        ? 400
        : 40;
    }
  );
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(400);
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(1_000_000);
  const offsets = new WeakMap<Element, number>();
  vi.spyOn(Element.prototype, "scrollTop", "get").mockImplementation(function (
    this: Element
  ) {
    return offsets.get(this) ?? 0;
  });
  vi.spyOn(Element.prototype, "scrollTop", "set").mockImplementation(function (
    this: Element,
    top: number
  ) {
    offsets.set(this, top);
  });
  const previousScrollTo = Element.prototype.scrollTo;
  Element.prototype.scrollTo = function (
    this: Element,
    options?: ScrollToOptions | number
  ) {
    offsets.set(this, typeof options === "number" ? 0 : (options?.top ?? 0));
    this.dispatchEvent(new Event("scroll"));
  };
  releases.push(() => {
    Element.prototype.scrollTo = previousScrollTo;
  });
  const observed: { notify: () => void; targets: Element[] }[] = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      private readonly entry: { notify: () => void; targets: Element[] };
      constructor(callback: () => void) {
        this.entry = { notify: callback, targets: [] };
        observed.push(this.entry);
      }
      observe(target: Element) {
        this.entry.targets.push(target);
      }
      unobserve() {
        return undefined;
      }
      disconnect() {
        return undefined;
      }
    }
  );
  // Only the layout's own observer: the virtualizer's reads entries.
  return () => {
    for (const { notify, targets } of observed) {
      if (
        targets.some(
          (target) =>
            target.getAttribute("data-adapttable-part") === "view-items"
        )
      )
        notify();
    }
  };
}

describe("views: a windowed host layout", () => {
  const MANY: Invoice[] = Array.from({ length: 2000 }, (_, index) => ({
    id: `r${String(index)}`,
    customer: `Customer ${String(index)}`,
    status: "paid",
    amount: index,
  }));

  const lines = (view: CustomLayoutView<Invoice>): VNode => {
    const virtual = view.virtual;
    if (!virtual) return list(view);
    return h("div", view.containerProps, [
      h("div", { style: { height: `${String(virtual.before)}px` } }),
      ...virtual.lines.map((line) =>
        h(
          "div",
          { key: line.key, ...virtual.lineProps(line) },
          line.items.map(({ row, index }) =>
            h(
              "article",
              { key: row.id, ...view.itemProps(row, index) },
              row.customer
            )
          )
        )
      ),
      h("div", { style: { height: `${String(virtual.after)}px` } }),
    ]);
  };

  function linesTable(
    onRender: (view: CustomLayoutView<Invoice>) => void,
    limit: number | undefined,
    /** `null` measures items per line from the layout. */
    itemsPerLine: number | null = 3
  ) {
    mount(
      () => () =>
        h(DataTable<Invoice>, {
          data: MANY,
          columns: COLUMNS,
          rowKey: (row: Invoice) => row.id,
          defaults: limit === undefined ? undefined : { limit },
          paginationMode: "infinite",
          maxHeight: 400,
          features: [
            urlState({ adapter: memorySearch() }),
            virtualize(),
            views<Invoice>({
              defaultMode: "lines",
              modes: [
                {
                  key: "lines",
                  label: "Lines",
                  itemsPerLine: itemsPerLine ?? undefined,
                  render: (view) => {
                    onRender(view);
                    return lines(view);
                  },
                },
              ],
            }),
          ],
        })
    );
  }

  it("windows 2,000 rows into lines and focuses the last row's item with End", async () => {
    stubLayout(() => 960);
    let latest: CustomLayoutView<Invoice> | undefined;
    linesTable((view) => (latest = view), 2000);
    await until(() => part("view-line") !== null);
    expect(latest?.rows).toHaveLength(2000);
    expect(latest?.virtual?.perLine).toBe(3);
    const rendered = document.querySelectorAll(
      "[data-adapttable-part='view-item']"
    );
    expect(rendered.length).toBeGreaterThan(0);
    expect(rendered.length).toBeLessThan(200);
    item(0).focus();
    key(item(0), "End");
    await until(
      () =>
        document.activeElement ===
        document.querySelector("[data-adapttable-item-index='1999']")
    );
    expect(
      document.querySelectorAll("[data-adapttable-part='view-item']").length
    ).toBeLessThan(200);
  });

  it("loads the next page when the window reaches the last line", async () => {
    stubLayout(() => 960);
    const counts: number[] = [];
    linesTable((view) => counts.push(view.rows.length), undefined);
    await until(() => part("view-line") !== null);
    const first = counts[0] ?? 0;
    expect(first).toBeLessThan(2000);
    await until(() => (counts.at(-1) ?? 0) > first);
  });

  it("measures items per line from the line's width and re-keys on a narrower container", async () => {
    let width = 960;
    const resize = stubLayout(() => width);
    const seen: number[] = [];
    linesTable((view) => seen.push(view.virtual?.perLine ?? 0), 30, null);
    await until(() => seen.at(-1) === 3);
    width = 640;
    resize();
    await until(() => seen.at(-1) === 2);
    const indexes = [
      ...document.querySelectorAll("[data-adapttable-part='view-item']"),
    ].map((node) => node.getAttribute("data-adapttable-item-index"));
    expect(new Set(indexes).size).toBe(indexes.length);
    expect(indexes.slice(0, 4)).toEqual(["0", "1", "2", "3"]);
  });
});

describe("views()", () => {
  it("refuses a built-in key, a duplicate and an unknown default at the call", () => {
    const render = () => null;
    expect(() =>
      views({ modes: [{ key: "cards", label: "Cards", render }] })
    ).toThrow('views: mode key "cards" is built in; choose another key');
    expect(() =>
      views({
        modes: [
          { key: "list", label: "List", render },
          { key: "list", label: "List", render },
        ],
      })
    ).toThrow('views: mode key "list" is declared twice');
    expect(() => views({ defaultMode: "nope" })).toThrow(
      'views: defaultMode "nope" is not a declared mode'
    );
  });
});

for (const test of viewsTests({
  search,
  cards,
  name: "vue-unstyled",
  DataTable,
}))
  it(test.name, test.run);
