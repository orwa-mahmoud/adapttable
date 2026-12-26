import {
  ACTIVE_FILTER_CHIPS,
  resetDevWarnings,
  slotRender,
} from "@adapttable/core/binding";
import {
  type CustomLayoutView,
  filters,
  selection,
  useFilter,
  usePagination,
  useSearch,
  useSort,
  useTableLink,
  useViews,
  views,
  virtualize,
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

import { cards } from "../src/features/cards";
import { extendFeature } from "../src/features/tableFeature";
import { FILTERS_PANEL } from "../src/features/toolbarEntries";
import { urlState } from "../src/features/urlState";
import type { DataTableProps } from "../src/tableAdapterContracts";
import { surfaceTable } from "./fixtures/surfaceTable";

interface Invoice {
  id: string;
  customer: string;
  status: string;
  amount: number;
}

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
    accessor: (row: Invoice) => row.customer,
  },
  { key: "status", header: "Status", accessor: (row: Invoice) => row.status },
  {
    key: "amount",
    header: "Amount",
    sortable: true,
    accessor: (row: Invoice) => row.amount,
    formatValue: (row: Invoice) => `$${row.amount.toFixed(2)}`,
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
        h("button", { type: "button" }, `open ${view.rowId(row)}`),
        view.selection
          ? h("input", {
              type: "checkbox",
              "aria-label": `select ${view.rowId(row)}`,
              checked: view.selection.isSelected(row),
              onChange: () => view.selection?.toggle(row),
            })
          : null,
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
  resetDevWarnings();
});

function mount(setup: () => () => VNodeChild): void {
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp(defineComponent({ setup }));
  app.mount(root);
  releases.push(() => {
    app.unmount();
    root.remove();
  });
}

function table(props: DataTableProps<Invoice>) {
  return surfaceTable<Invoice>(() => props);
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

describe("views: modes through the table link", () => {
  it("switches modes, selects and sets the active row, and writes both to the URL", async () => {
    const adapter = memorySearch();
    let modes: ReturnType<typeof useViews> | undefined;
    mount(() => {
      const link = useTableLink<Invoice>();
      modes = useViews(link);
      const Table = table({
        data: ROWS,
        columns: COLUMNS,
        rowKey: (row) => row.id,
        forceMobile: false,
        features: [
          urlState({ adapter: adapter }),
          cards(),
          selection(),
          views<Invoice>({ modes: [LIST_MODE] }),
          link.feature,
        ],
      });
      return () => h(Table);
    });
    await until(() => modes?.ready === true);
    expect(modes?.modes.map((mode) => mode.key)).toEqual([
      "table",
      "cards",
      "list",
    ]);
    await until(() => document.querySelector("table") !== null);

    modes!.mode = "cards";
    await until(() => part("cards") !== null);
    await until(() => adapter.getSearch().includes("view=cards"));

    modes!.setMode("list");
    await until(() => part("view-body") !== null);
    await until(() => adapter.getSearch().includes("view=list"));
    expect(document.querySelector("table")).toBeNull();
    expect(part("view-items")?.getAttribute("role")).toBe("list");
    expect(part("view-items")?.getAttribute("aria-label")).toBeTruthy();

    key(item(1), " ");
    await until(() => item(1).getAttribute("data-selected") === "");
    document
      .querySelector<HTMLInputElement>("input[aria-label='select r3']")
      ?.click();
    await until(() => item(3).getAttribute("data-selected") === "");
    expect(item(3).getAttribute("aria-current")).toBeNull();

    item(2).click();
    await until(() => item(2).getAttribute("aria-current") === "true");
    await until(() => adapter.getSearch().includes("active=r2"));
    expect(modes?.activeRowId).toBe("r2");
    document.querySelector<HTMLButtonElement>("button[type='button']")?.click();
    await nextTick();
    expect(item(0).getAttribute("aria-current")).toBeNull();

    modes!.setActiveRow(undefined);
    await until(() => !adapter.getSearch().includes("active="));
    modes!.setMode("table");
    await until(() => document.querySelector("table") !== null);
    await until(() => !adapter.getSearch().includes("view="));
  });

  it("falls back to the default mode for a mode nobody declared", async () => {
    const Table = table({
      data: ROWS,
      columns: COLUMNS,
      rowKey: (row) => row.id,
      forceMobile: false,
      features: [
        urlState({ adapter: memorySearch("view=gallery") }),
        views<Invoice>({ modes: [LIST_MODE] }),
      ],
    });
    mount(() => () => h(Table));
    await until(() => document.querySelector("table") !== null);
    expect(part("view-body")).toBeNull();
  });
});

describe("views: a host layout", () => {
  function host(
    options: {
      readonly render?: (view: CustomLayoutView<Invoice>) => VNodeChild;
      readonly data?: readonly Invoice[];
      readonly search?: string;
      readonly itemsPerLine?: number | "measured";
      readonly dir?: "ltr" | "rtl";
    } = {}
  ) {
    const {
      render = list,
      data = ROWS,
      search = "",
      itemsPerLine = 3,
      dir,
    } = options;
    const perLine = itemsPerLine === "measured" ? {} : { itemsPerLine };
    const Table = table({
      data,
      columns: COLUMNS,
      rowKey: (row) => row.id,
      forceMobile: false,
      dir,
      features: [
        urlState({ adapter: memorySearch(search) }),
        views<Invoice>({
          defaultMode: "list",
          modes: [{ key: "list", label: "List", ...perLine, render }],
        }),
      ],
    });
    mount(() => () => h(Table));
  }

  it("draws the rows a search matches, not the no-results state", async () => {
    host({
      search: "q=Customer 1",
      render: (view) =>
        view.noResults ? h("p", { "data-testid": "none" }, "none") : list(view),
    });
    await until(() => part("view-item") !== null);
    expect(document.querySelector("[data-testid='none']")).toBeNull();
    expect(item(0).textContent).toContain("Customer 1");
  });

  it("moves real focus by item and by line, jumps to both ends and ignores keys it does not own", async () => {
    host();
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
    key(item(0), "x");
    expect(document.activeElement).toBe(item(0));
    const inner = document.querySelector<HTMLElement>("button[type='button']");
    if (!inner) throw new Error("the item has no button");
    key(inner, "ArrowRight");
    expect(document.activeElement).toBe(item(0));
    key(item(0), " ");
    expect(item(0).getAttribute("data-selected")).toBeNull();
    key(item(0), "Enter");
    await until(() => item(0).getAttribute("aria-current") === "true");
  });

  it("swaps the arrows in a right-to-left table", async () => {
    host({ dir: "rtl" });
    await until(() => part("view-item") !== null);
    item(0).focus();
    key(item(0), "ArrowLeft");
    expect(document.activeElement).toBe(item(1));
  });

  it("renders a cell exactly as the table does and warns for a key that names no column", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const seen: unknown[] = [];
    host({
      render: (view) => {
        const first = view.rows[0];
        if (first) seen.push(view.cell(first, "missing"));
        return list(view);
      },
    });
    await until(
      () => document.querySelector("[data-testid='amount-r2']") !== null
    );
    expect(
      document.querySelector("[data-testid='amount-r2']")?.textContent
    ).toBe("$30.00");
    expect(seen.at(-1)).toBeNull();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining(
        'views: cell(row, "missing") names no column. Declared columns: customer, status, amount'
      )
    );
  });

  it("hands the layout its empty and no-results states with no window", async () => {
    const states: {
      empty: boolean;
      noResults: boolean;
      loading: boolean;
      virtual: unknown;
    }[] = [];
    const render = (view: CustomLayoutView<Invoice>): VNodeChild => {
      states.push({
        empty: view.empty,
        noResults: view.noResults,
        loading: view.loading,
        virtual: view.virtual,
      });
      return view.empty
        ? h(
            "button",
            {
              type: "button",
              "data-testid": "clear",
              onClick: view.clearSearchAndFilters,
            },
            view.labels.clearAll
          )
        : list(view);
    };
    host({ render, data: [] });
    await until(() => states.at(-1)?.empty === true);
    expect(states.at(-1)).toEqual({
      empty: true,
      noResults: false,
      loading: false,
      virtual: undefined,
    });
    expect(part("empty")).toBeNull();
    releases.splice(0).forEach((release) => release());
    host({ render, search: "q=nobody" });
    await until(() => states.at(-1)?.noResults === true);
    document.querySelector<HTMLButtonElement>("[data-testid='clear']")?.click();
    await until(() => part("view-item") !== null);
  });

  it("measures items per line from the drawn items when the mode names none", async () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function (this: Element) {
        const index = Number(
          this.getAttribute("data-adapttable-item-index") ?? 0
        );
        const top = Math.floor(index / 3) * 40;
        return DOMRect.fromRect({ x: 0, y: top, width: 100, height: 40 });
      }
    );
    const observed: (() => void)[] = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          observed.push(callback);
        }
        observe() {
          return undefined;
        }
        disconnect() {
          return undefined;
        }
      }
    );
    host({ itemsPerLine: "measured" });
    await until(() => part("view-item") !== null);
    for (const notify of observed) notify();
    await nextTick();
    item(0).focus();
    key(item(0), "ArrowDown");
    expect(document.activeElement).toBe(item(3));
  });

  it("measures again when the host resizes its items", async () => {
    let perLine = 3;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function (this: Element) {
        const index = Number(
          this.getAttribute("data-adapttable-item-index") ?? 0
        );
        const top = Math.floor(index / perLine) * 40;
        return DOMRect.fromRect({ x: 0, y: top, width: 100, height: 40 });
      }
    );
    const watched = new Map<Element, () => void>();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(private readonly notify: () => void) {}
        observe(target: Element) {
          watched.set(target, this.notify);
        }
        unobserve(target: Element) {
          watched.delete(target);
        }
        disconnect() {
          for (const [target, notify] of watched)
            if (notify === this.notify) watched.delete(target);
        }
      }
    );
    host({ itemsPerLine: "measured" });
    await until(() => part("view-item") !== null);
    await nextTick();
    item(0).focus();
    key(item(0), "ArrowDown");
    expect(document.activeElement).toBe(item(3));

    // Larger cards in a container of the same width: two fit on a line.
    perLine = 2;
    watched.get(item(0))?.();
    await nextTick();
    item(0).focus();
    key(item(0), "ArrowDown");
    expect(document.activeElement).toBe(item(2));
  });
});

/** jsdom has no layout: a 400px box, 40px lines, 304px items. */
function stubLayout(lineWidth: () => number): () => void {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      const name = this.getAttribute("data-adapttable-part");
      const widths: Readonly<Record<string, number>> = {
        "view-item": 304,
        "view-line": lineWidth(),
      };
      const width = widths[name ?? ""] ?? 960;
      const height = name === "scroll-box" ? 400 : 40;
      return DOMRect.fromRect({ x: 0, y: 0, width, height });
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
    options: {
      readonly limit?: number;
      readonly itemsPerLine?: number | "measured";
      readonly data?: readonly Invoice[];
      readonly paged?: boolean;
    } = {}
  ) {
    const { limit, itemsPerLine = 3, data = MANY, paged = false } = options;
    const perLine = itemsPerLine === "measured" ? {} : { itemsPerLine };
    const Table = table({
      data,
      columns: COLUMNS,
      rowKey: (row) => row.id,
      forceMobile: false,
      defaults: limit === undefined ? undefined : { limit },
      paginationMode: paged ? "paged" : "infinite",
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
              ...perLine,
              render: (view) => {
                onRender(view);
                return lines(view);
              },
            },
          ],
        }),
      ],
    });
    mount(() => () => h(Table));
  }

  it("windows 2,000 rows into lines, pages by a screen and focuses the last row's item with End", async () => {
    stubLayout(() => 960);
    let latest: CustomLayoutView<Invoice> | undefined;
    linesTable((view) => (latest = view), { limit: 2000 });
    await until(() => part("view-line") !== null);
    expect(latest?.rows).toHaveLength(2000);
    expect(latest?.virtual?.perLine).toBe(3);
    const drawn = () =>
      document.querySelectorAll("[data-adapttable-part='view-item']").length;
    expect(drawn()).toBeGreaterThan(0);
    expect(drawn()).toBeLessThan(200);
    item(0).focus();
    key(item(0), "PageDown");
    await until(
      () =>
        document.activeElement ===
        document.querySelector("[data-adapttable-item-index='30']")
    );
    key(item(30), "End");
    await until(
      () =>
        document.activeElement ===
        document.querySelector("[data-adapttable-item-index='1999']")
    );
    expect(drawn()).toBeLessThan(200);
    latest?.virtual?.scrollToIndex(0);
    await until(() => part("view-item") !== null);
  });

  it("prints every line, and goes back to its window after", async () => {
    stubLayout(() => 960);
    linesTable(() => undefined, { limit: 600 });
    const drawn = () =>
      document.querySelectorAll("[data-adapttable-part='view-item']").length;
    await until(() => drawn() > 0);
    expect(drawn()).toBeLessThan(200);
    window.dispatchEvent(new Event("beforeprint"));
    // `window.print()` reads the page as soon as its listeners return.
    expect(drawn()).toBe(600);
    window.dispatchEvent(new Event("afterprint"));
    await until(() => drawn() < 200);
  });

  it("lets Tab enter the list when the item it left is scrolled out of the window", async () => {
    stubLayout(() => 960);
    let latest: CustomLayoutView<Invoice> | undefined;
    linesTable((view) => (latest = view), { limit: 2000 });
    await until(() => part("view-line") !== null);
    latest?.virtual?.scrollToIndex(1500);
    await until(
      () =>
        document.querySelector("[data-adapttable-item-index='0']") === null &&
        part("view-item") !== null
    );
    const entries = document.querySelectorAll<HTMLElement>(
      "[data-adapttable-part='view-item'][tabindex='0']"
    );
    expect(entries).toHaveLength(1);
  });

  it("loads the next page when the window reaches the last line", async () => {
    stubLayout(() => 960);
    const counts: number[] = [];
    linesTable((view) => counts.push(view.rows.length));
    await until(() => part("view-line") !== null);
    const first = counts[0] ?? 0;
    expect(first).toBeLessThan(2000);
    await until(() => (counts.at(-1) ?? 0) > first);
  });

  it("draws every row with no window on a paged table", async () => {
    const seen: unknown[] = [];
    linesTable((view) => seen.push(view.virtual), {
      paged: true,
      data: ROWS,
    });
    await until(
      () =>
        document.querySelectorAll("[data-adapttable-part='view-item']")
          .length === 9
    );
    expect(part("view-line")).toBeNull();
    expect(seen.every((virtual) => virtual === undefined)).toBe(true);
  });

  it("measures items per line from the line's width and re-keys on a narrower container", async () => {
    let width = 960;
    const resize = stubLayout(() => width);
    const seen: number[] = [];
    linesTable((view) => seen.push(view.virtual?.perLine ?? 0), {
      limit: 30,
      itemsPerLine: "measured",
    });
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

/** The filters feature with its panel and chips drawn as nothing. */
function withFilterPanel(
  feature: ReturnType<typeof filters<Invoice>>
): ReturnType<typeof filters<Invoice>> {
  return extendFeature(feature, [
    slotRender(FILTERS_PANEL, () => null),
    slotRender(ACTIVE_FILTER_CHIPS, () => null),
  ]);
}

describe("host-drawn controls through a table link", () => {
  function page(mounted: () => boolean, adapter = memorySearch()) {
    const controls: {
      status?: ReturnType<typeof useFilter>;
      amount?: ReturnType<typeof useFilter>;
      sort?: ReturnType<typeof useSort>;
      search?: ReturnType<typeof useSearch>;
    } = {};
    mount(() => {
      const link = useTableLink<Invoice>();
      controls.status = useFilter(link, "status");
      controls.amount = useFilter(link, "amount");
      controls.sort = useSort(link);
      controls.search = useSearch(link, { debounceMs: 0 });
      const Table = table({
        data: ROWS.slice(0, 6),
        columns: COLUMNS,
        rowKey: (row) => row.id,
        forceMobile: false,
        features: [
          urlState({ adapter: adapter }),
          withFilterPanel(
            filters<Invoice>([
              {
                key: "status",
                type: "select",
                label: "Status",
                external: true,
                options: [
                  { value: "paid", label: "Paid" },
                  { value: "unpaid", label: "Unpaid" },
                ],
              },
              { key: "amount", type: "numberRange", label: "Amount" },
            ])
          ),
          link.feature,
        ],
      });
      return () => (mounted() ? h(Table) : null);
    });
    return controls;
  }

  const rowIds = () =>
    [...document.querySelectorAll("[data-row-id]")].map((row) =>
      row.getAttribute("data-row-id")
    );

  it("reports not ready and warns instead of writing before the table mounts", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const controls = page(() => false);
    expect(controls.status?.ready).toBe(false);
    expect(controls.status?.options).toEqual([]);
    expect(controls.sort?.ready).toBe(false);
    expect(controls.search?.ready).toBe(false);
    controls.status?.set("paid");
    controls.sort?.set("amount");
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("the linked table has not mounted")
    );
  });

  it("reads the table and writes the filter, its range ends, the sort and the search", async () => {
    const adapter = memorySearch();
    const controls = page(() => true, adapter);
    await until(() => controls.status?.ready === true);
    const { status, amount, sort, search } = controls;
    if (!status || !amount || !sort || !search)
      throw new Error("the controls did not mount");
    expect(status.key).toBe("status");
    expect(status.label).toBe("Status");
    expect(status.type).toBe("select");
    expect(status.placeholder).toBeUndefined();
    expect(status.loadingOptions).toBe(false);
    expect(status.options.map((option) => option.value)).toEqual([
      "paid",
      "unpaid",
    ]);
    expect(sort.options.map((option) => option.value)).toEqual(["amount"]);

    status.value = "paid";
    await until(() => adapter.getSearch().includes("f_status=paid"));
    expect(status.active).toBe(true);
    await until(() => rowIds().join() === "r0,r2,r4");
    amount.range?.setStart(20);
    amount.range?.setEnd(40);
    await until(() => rowIds().join() === "r2");
    status.clear();
    await until(() => rowIds().join() === "r1,r2,r3");
    expect(status.value).toBeUndefined();

    sort.value = "amount";
    await until(() => sort.value === "amount" && sort.direction === "asc");
    sort.set("amount", "desc");
    await until(() => rowIds().join() === "r3,r2,r1");
    sort.toggleDirection();
    await until(() => sort.direction === "asc");
    sort.clear();
    await until(() => sort.value === undefined);

    search.value = "Customer 3";
    await until(() => rowIds().join() === "r3");
    expect(adapter.getSearch()).toContain("q=Customer");
    search.set("Customer");
    await until(() => rowIds().length === 3);
    search.clear();
    expect(search.value).toBe("");
  });
});

describe("pagination through the table link", () => {
  it("reads the linked table's pages and moves the page and its size", async () => {
    let pagination: ReturnType<typeof usePagination<Invoice>> | undefined;
    mount(() => {
      const link = useTableLink<Invoice>();
      pagination = usePagination(link);
      const Table = table({
        data: ROWS,
        columns: COLUMNS,
        rowKey: (row) => row.id,
        forceMobile: false,
        paginationMode: "paged",
        pager: false,
        defaults: { limit: 2 },
        features: [link.feature],
      });
      return () => h(Table);
    });
    await until(() => pagination?.ready === true);
    expect(pagination).toMatchObject({
      page: 1,
      totalPages: 5,
      limit: 2,
      total: 9,
      fromIndex: 1,
      toIndex: 2,
    });
    expect(pagination?.pageSizeOptions).toContain(2);
    expect(pagination?.defaultLimit).toBe(2);

    pagination!.page = 3;
    await until(() => pagination?.fromIndex === 5);
    pagination!.onPageChange(5);
    await until(() => pagination?.toIndex === 9);
    pagination!.limit = 3;
    await until(() => pagination?.totalPages === 3);
    pagination!.onLimitChange(5);
    await until(() => pagination?.limit === 5);
    expect(pagination?.totalPages).toBe(2);
  });
});
