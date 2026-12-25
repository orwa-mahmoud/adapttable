import { createMemoryAdapter } from "@adapttable/react";
import {
  type CustomLayoutView,
  useTableLink,
  useViews,
  views,
} from "@adapttable/react/features";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { viewsTests } from "../../react/test/kit/suites/views";
import { cards } from "./cards";
import { kit } from "./data-table.test-utils";
import { DataTable } from "./DataTable";
import { filters } from "./filters";
import { selection } from "./selection";
import { virtualize } from "./virtualize";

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
  { key: "customer", header: "Customer", sortable: true },
  { key: "status", header: "Status" },
  {
    key: "amount",
    header: "Amount",
    sortable: true,
    accessor: (row: Invoice) => money.format(row.amount),
  },
];

function List({ view }: { view: CustomLayoutView<Invoice> }) {
  return (
    <div {...view.containerProps} className="grid">
      {view.rows.map((row, index) => (
        <article key={view.rowId(row)} {...view.itemProps(row, index)}>
          <h3>{row.customer}</h3>
          <span data-testid={`amount-${view.rowId(row)}`}>
            {view.cell(row, "amount")}
          </span>
        </article>
      ))}
    </div>
  );
}

const LIST_MODE = {
  key: "list",
  label: "List",
  itemsPerLine: 3,
  render: (view: CustomLayoutView<Invoice>) => <List view={view} />,
};

function item(index: number): HTMLElement {
  const found = document.querySelector<HTMLElement>(
    `[data-adapttable-item-index="${String(index)}"]`
  );
  if (!found) throw new Error(`item ${String(index)} is not rendered`);
  return found;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("views: modes", () => {
  function Page({
    adapter,
  }: {
    adapter: ReturnType<typeof createMemoryAdapter>;
  }) {
    const link = useTableLink<Invoice>();
    const modes = useViews(link);
    return (
      <>
        {modes.modes.map((mode) => (
          <button
            key={mode.key}
            type="button"
            onClick={() => modes.setMode(mode.key)}
          >
            {mode.label}
          </button>
        ))}
        <DataTable
          data={ROWS}
          columns={COLUMNS}
          rowKey={(row) => row.id}
          urlAdapter={adapter}
          features={[
            cards(),
            filters<Invoice>([{ key: "status", type: "select", options: [] }]),
            selection(),
            views<Invoice>({ modes: [LIST_MODE] }),
            link.feature,
          ]}
        />
      </>
    );
  }

  it("switches modes and keeps search, filters, sort, selection and the active row", async () => {
    const adapter = createMemoryAdapter(
      "?q=Customer&f_status=paid&sortBy=amount&sortDir=desc"
    );
    render(<Page adapter={adapter} />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "List" })).toBeInTheDocument()
    );
    expect(
      screen.getAllByRole("button").map((button) => button.textContent)
    ).toEqual(expect.arrayContaining(["Table", "Cards", "List"]));
    // Table, as today.
    expect(document.querySelector("table")).not.toBeNull();
    const before = [...document.querySelectorAll("[data-row-id]")].map((row) =>
      row.getAttribute("data-row-id")
    );
    expect(before).toEqual(["r8", "r6", "r4", "r2", "r0"]);
    fireEvent.click(
      document.querySelector<HTMLInputElement>(
        "[data-row-id='r6'] input[type='checkbox']"
      )!
    );

    fireEvent.click(screen.getByRole("button", { name: "Cards" }));
    await waitFor(() =>
      expect(
        document.querySelector("[data-adapttable-part='cards']")
      ).not.toBeNull()
    );
    await waitFor(() => expect(adapter.getSearch()).toContain("view=cards"));

    fireEvent.click(screen.getByRole("button", { name: "List" }));
    await waitFor(() =>
      expect(
        document.querySelector("[data-adapttable-part='view-body']")
      ).not.toBeNull()
    );
    await waitFor(() => expect(adapter.getSearch()).toContain("view=list"));
    const items = [
      ...document.querySelectorAll("[data-adapttable-part='view-item']"),
    ];
    expect(items.map((node) => node.querySelector("h3")?.textContent)).toEqual([
      "Customer 8",
      "Customer 6",
      "Customer 4",
      "Customer 2",
      "Customer 0",
    ]);
    expect(item(1)).toHaveAttribute("data-selected", "");
    fireEvent.click(item(2));
    await waitFor(() =>
      expect(item(2)).toHaveAttribute("aria-current", "true")
    );
    await waitFor(() => expect(adapter.getSearch()).toContain("active=r4"));
    // The toolbar and the footer stay; only the body is the host's.
    expect(
      document.querySelector("[data-adapttable-part='toolbar']")
    ).not.toBeNull();
    expect(document.querySelector("table")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Table" }));
    await waitFor(() => expect(document.querySelector("table")).not.toBeNull());
    await waitFor(() => expect(adapter.getSearch()).not.toContain("view="));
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

  it("draws the mobile cards at desktop width in cards mode", async () => {
    const adapter = createMemoryAdapter("?view=cards");
    render(<Page adapter={adapter} />);
    await waitFor(() =>
      expect(
        document.querySelector("[data-adapttable-part='cards']")
      ).not.toBeNull()
    );
    expect(document.querySelector("table")).toBeNull();
  });

  it("falls back to the default mode for a mode the URL names but nobody declared", async () => {
    render(<Page adapter={createMemoryAdapter("?view=gallery")} />);
    await waitFor(() => expect(document.querySelector("table")).not.toBeNull());
  });
});

describe("views: a host layout", () => {
  function Host({
    adapter,
    extra = [],
    paginationMode,
    data = ROWS,
  }: {
    adapter: ReturnType<typeof createMemoryAdapter>;
    extra?: readonly ReturnType<typeof virtualize>[];
    paginationMode?: "paged" | "infinite";
    data?: readonly Invoice[];
  }) {
    return (
      <DataTable
        data={data}
        columns={COLUMNS}
        rowKey={(row) => row.id}
        urlAdapter={adapter}
        paginationMode={paginationMode}
        features={[
          cards(),
          views<Invoice>({ modes: [LIST_MODE], defaultMode: "list" }),
          ...extra,
        ]}
      />
    );
  }

  it("moves real focus as item navigation defines and sets the active row with Enter", async () => {
    const adapter = createMemoryAdapter();
    render(<Host adapter={adapter} />);
    await waitFor(() => expect(item(0)).toHaveAttribute("tabindex", "0"));
    expect(item(1)).toHaveAttribute("tabindex", "-1");
    item(0).focus();
    fireEvent.keyDown(item(0), { key: "ArrowRight" });
    expect(document.activeElement).toBe(item(1));
    fireEvent.keyDown(item(1), { key: "ArrowDown" });
    expect(document.activeElement).toBe(item(4));
    fireEvent.keyDown(item(4), { key: "End" });
    expect(document.activeElement).toBe(item(8));
    fireEvent.keyDown(item(8), { key: "Home" });
    expect(document.activeElement).toBe(item(0));
    await waitFor(() => expect(item(0)).toHaveAttribute("tabindex", "0"));
    fireEvent.keyDown(item(0), { key: "Enter" });
    await waitFor(() =>
      expect(item(0)).toHaveAttribute("aria-current", "true")
    );
    await waitFor(() => expect(adapter.getSearch()).toContain("active=r0"));
  });

  it("leaves a click on a control inside an item to that control", async () => {
    function WithButton() {
      return (
        <DataTable
          data={ROWS}
          columns={COLUMNS}
          rowKey={(row) => row.id}
          urlSync={false}
          features={[
            cards(),
            views<Invoice>({
              defaultMode: "list",
              modes: [
                {
                  key: "list",
                  label: "List",
                  render: (view) => (
                    <div {...view.containerProps}>
                      {view.rows.map((row, index) => (
                        <article key={row.id} {...view.itemProps(row, index)}>
                          <button type="button">open {row.id}</button>
                        </article>
                      ))}
                    </div>
                  ),
                },
              ],
            }),
          ]}
        />
      );
    }
    render(<WithButton />);
    await waitFor(() => expect(item(0)).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "open r0" }));
    expect(item(0)).not.toHaveAttribute("aria-current");
  });

  it("renders a cell exactly as the table cell does", async () => {
    render(<Host adapter={createMemoryAdapter()} />);
    await waitFor(() =>
      expect(screen.getByTestId("amount-r2")).toHaveTextContent("$30.00")
    );
  });

  it("draws every row with no window when the table does not compose virtualize()", async () => {
    const seen: (CustomLayoutView<Invoice>["virtual"] | "unset")[] = [];
    function Probe() {
      return (
        <DataTable
          data={ROWS}
          columns={COLUMNS}
          rowKey={(row) => row.id}
          urlSync={false}
          features={[
            cards(),
            views<Invoice>({
              defaultMode: "list",
              modes: [
                {
                  ...LIST_MODE,
                  render: (view) => {
                    seen.push(view.virtual);
                    return <List view={view} />;
                  },
                },
              ],
            }),
          ]}
        />
      );
    }
    render(<Probe />);
    await waitFor(() =>
      expect(
        document.querySelectorAll("[data-adapttable-part='view-item']")
      ).toHaveLength(9)
    );
    expect(seen.every((virtual) => virtual === undefined)).toBe(true);
  });

  it("draws every row with no window on a paged table, even with virtualize()", async () => {
    render(
      <Host
        adapter={createMemoryAdapter()}
        extra={[virtualize()]}
        paginationMode="paged"
      />
    );
    await waitFor(() =>
      expect(
        document.querySelectorAll("[data-adapttable-part='view-item']")
      ).toHaveLength(9)
    );
    expect(
      document.querySelector("[data-adapttable-part='view-line']")
    ).toBeNull();
  });

  it("draws the loading and empty states it is given", async () => {
    const states: { loading: boolean; empty: boolean; noResults: boolean }[] =
      [];
    render(
      <DataTable
        data={[] as Invoice[]}
        columns={COLUMNS}
        rowKey={(row) => row.id}
        urlSync={false}
        features={[
          cards(),
          views<Invoice>({
            defaultMode: "list",
            modes: [
              {
                key: "list",
                label: "List",
                render: (view) => {
                  states.push({
                    loading: view.loading,
                    empty: view.empty,
                    noResults: view.noResults,
                  });
                  return view.empty ? <p>nothing here</p> : null;
                },
              },
            ],
          }),
        ]}
      />
    );
    await waitFor(() =>
      expect(screen.getByText("nothing here")).toBeInTheDocument()
    );
    expect(states.at(-1)).toEqual({
      loading: false,
      empty: true,
      noResults: false,
    });
    expect(document.querySelector("[data-adapttable-part='empty']")).toBeNull();
  });
});

/** `Element.prototype.scrollTo`, which jsdom lacks, for the length of a test. */
const scrollStub = {
  previous: undefined as Element["scrollTo"] | undefined,
  install(scroll: (element: Element, top: number) => void) {
    this.previous = Element.prototype.scrollTo;
    Element.prototype.scrollTo = function (
      this: Element,
      options?: ScrollToOptions | number
    ) {
      const top = typeof options === "number" ? 0 : (options?.top ?? 0);
      scroll(this, top);
    };
  },
  restore() {
    if (this.previous) Element.prototype.scrollTo = this.previous;
  },
};

/** jsdom has no layout: a 400px box, 40px lines, 304px items. */
function stubLayout(lineWidth: () => number) {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      const part = this.getAttribute("data-adapttable-part");
      const widths: Readonly<Record<string, number>> = {
        "view-item": 304,
        "view-line": lineWidth(),
      };
      const width = widths[part ?? ""] ?? 960;
      const height = part === "view-body" ? 400 : 40;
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
      return this.getAttribute("data-adapttable-part") === "view-body"
        ? 400
        : 40;
    }
  );
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(400);
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(1_000_000);
  // The virtualizer scrolls the box and reads the offset back on `scroll`.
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
  scrollStub.install((element, top) => {
    offsets.set(element, top);
    element.dispatchEvent(new Event("scroll"));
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
  afterEach(() => {
    vi.unstubAllGlobals();
    scrollStub.restore();
  });

  const MANY: Invoice[] = Array.from({ length: 2000 }, (_, index) => ({
    id: `r${String(index)}`,
    customer: `Customer ${String(index)}`,
    status: "paid",
    amount: index,
  }));

  function Lines({ view }: { view: CustomLayoutView<Invoice> }) {
    const virtual = view.virtual;
    if (!virtual) return <List view={view} />;
    return (
      <div {...view.containerProps}>
        <div style={{ height: virtual.before }} />
        {virtual.lines.map((line) => (
          <div key={line.key} {...virtual.lineProps(line)}>
            {line.items.map(({ row, index }) => (
              <article key={row.id} {...view.itemProps(row, index)}>
                {row.customer}
              </article>
            ))}
          </div>
        ))}
        <div style={{ height: virtual.after }} />
      </div>
    );
  }

  function linesTable(
    onRender: (view: CustomLayoutView<Invoice>) => void,
    limit?: number
  ) {
    return (
      <DataTable
        data={MANY}
        columns={COLUMNS}
        rowKey={(row) => row.id}
        urlSync={false}
        paginationMode="infinite"
        maxHeight={400}
        defaults={limit === undefined ? undefined : { limit }}
        features={[
          cards(),
          virtualize(),
          views<Invoice>({
            defaultMode: "lines",
            modes: [
              {
                key: "lines",
                label: "Lines",
                itemsPerLine: 3,
                render: (view) => {
                  onRender(view);
                  return <Lines view={view} />;
                },
              },
            ],
          }),
        ]}
      />
    );
  }

  it("windows 2,000 rows into lines and focuses the last row's item with End", async () => {
    stubLayout(() => 960);
    let latest: CustomLayoutView<Invoice> | undefined;
    render(linesTable((view) => (latest = view), 2000));
    await waitFor(() =>
      expect(
        document.querySelector("[data-adapttable-part='view-line']")
      ).not.toBeNull()
    );
    expect(latest?.rows).toHaveLength(2000);
    expect(latest?.virtual?.perLine).toBe(3);
    const rendered = document.querySelectorAll(
      "[data-adapttable-part='view-item']"
    );
    expect(rendered.length).toBeGreaterThan(0);
    expect(rendered.length).toBeLessThan(200);
    item(0).focus();
    fireEvent.keyDown(item(0), { key: "End" });
    await waitFor(() => expect(document.activeElement).toBe(item(1999)));
    expect(
      document.querySelectorAll("[data-adapttable-part='view-item']").length
    ).toBeLessThan(200);
  });

  it("loads the next page when the window reaches the last line", async () => {
    stubLayout(() => 960);
    const counts: number[] = [];
    render(linesTable((view) => counts.push(view.rows.length)));
    await waitFor(() =>
      expect(
        document.querySelector("[data-adapttable-part='view-line']")
      ).not.toBeNull()
    );
    const first = counts[0] ?? 0;
    expect(first).toBeLessThan(2000);
    await waitFor(() => expect(counts.at(-1)).toBeGreaterThan(first));
  });

  it("measures items per line from the line's width and re-keys on a narrower container", async () => {
    let width = 960;
    const resize = stubLayout(() => width);
    const seen: number[] = [];
    render(
      <DataTable
        data={MANY.slice(0, 30)}
        columns={COLUMNS}
        rowKey={(row) => row.id}
        urlSync={false}
        paginationMode="infinite"
        maxHeight={400}
        features={[
          cards(),
          virtualize(),
          views<Invoice>({
            defaultMode: "lines",
            modes: [
              {
                key: "lines",
                label: "Lines",
                render: (view) => {
                  seen.push(view.virtual?.perLine ?? 0);
                  return <Lines view={view} />;
                },
              },
            ],
          }),
        ]}
      />
    );
    await waitFor(() => expect(seen.at(-1)).toBe(3));
    width = 640;
    act(resize);
    await waitFor(() => expect(seen.at(-1)).toBe(2));
    const ids = [
      ...document.querySelectorAll("[data-adapttable-part='view-item']"),
    ].map((node) => node.getAttribute("data-adapttable-item-index"));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.slice(0, 4)).toEqual(["0", "1", "2", "3"]);
  });
});

for (const test of viewsTests(kit)) it(test.name, test.run);
