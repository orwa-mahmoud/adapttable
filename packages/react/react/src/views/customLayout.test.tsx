import { resetDevWarnings, type ViewModeDef } from "@adapttable/core/binding";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import { selection } from "../features/factories";
import type { TableFeature } from "../features/tableFeature";
import { urlState } from "../features/url-state";
import { virtualize } from "../features/virtualize";
import { TestTable } from "../internal/testTable";
import { useTableLink, useViews } from "../link/useTableLink";
import { createMemoryAdapter } from "../url/adapter";
import { views } from "./views";
import type { CustomLayoutRender, CustomLayoutView } from "./viewsContract";

interface Invoice {
  id: string;
  customer: string;
  amount: number;
}

const ROWS: Invoice[] = Array.from({ length: 9 }, (_, index) => ({
  id: `r${String(index)}`,
  customer: `Customer ${String(index)}`,
  amount: (index + 1) * 10,
}));

const COLUMNS: ColumnDef<Invoice>[] = [
  { key: "customer", header: "Customer", accessor: (row) => row.customer },
  {
    key: "amount",
    header: "Amount",
    accessor: (row) => `$${row.amount.toFixed(2)}`,
  },
];

function List({ view }: Readonly<{ view: CustomLayoutView<Invoice> }>) {
  return (
    <div {...view.containerProps}>
      {view.rows.map((row, index) => (
        <article key={view.rowId(row)} {...view.itemProps(row, index)}>
          <h3>{row.customer}</h3>
          <span data-testid={`amount-${view.rowId(row)}`}>
            {view.cell(row, "amount")}
          </span>
          <button type="button">open {view.rowId(row)}</button>
          {view.selection && (
            <input
              type="checkbox"
              aria-label={`select ${view.rowId(row)}`}
              checked={view.selection.isSelected(row)}
              onChange={() => view.selection?.toggle(row)}
            />
          )}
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

const part = (name: string) =>
  document.querySelector(`[data-adapttable-part="${name}"]`);

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  resetDevWarnings();
});

describe("views: modes through the table link", () => {
  function Page({
    adapter,
  }: Readonly<{ adapter: ReturnType<typeof createMemoryAdapter> }>) {
    const link = useTableLink<Invoice>();
    const modes = useViews(link);
    return (
      <>
        {modes.modes.map((mode) => (
          <button
            key={mode.key}
            type="button"
            aria-pressed={modes.mode === mode.key}
            onClick={() => modes.setMode(mode.key)}
          >
            {mode.label}
          </button>
        ))}
        <output data-testid="active">{modes.activeRowId ?? ""}</output>
        <TestTable
          data={ROWS}
          columns={COLUMNS}
          rowKey={(row) => row.id}

          forceMobile={false}
          features={[
            urlState({ adapter }),
            selection(),
            views<Invoice>({ modes: [LIST_MODE] }),
            link.feature,
          ]}
        />
      </>
    );
  }

  it("draws the table, then the host layout in place of the body, and writes the mode and the active row", async () => {
    const adapter = createMemoryAdapter();
    render(<Page adapter={adapter} />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "List" })).toBeInTheDocument()
    );
    expect(
      screen
        .getAllByRole("button")
        .filter((button) => button.hasAttribute("aria-pressed"))
        .map((button) => button.textContent)
    ).toEqual(["Table", "Cards", "List"]);
    expect(document.querySelector("table")).not.toBeNull();
    expect(part("view-body")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "List" }));
    await waitFor(() => expect(part("view-body")).not.toBeNull());
    await waitFor(() => expect(adapter.getSearch()).toContain("view=list"));
    expect(document.querySelector("table")).toBeNull();
    expect(part("toolbar")).not.toBeNull();
    expect(part("footer")).not.toBeNull();
    expect(part("view-items")).toHaveAttribute("role", "list");
    expect(part("view-items")?.getAttribute("aria-label")).toBeTruthy();

    // Space toggles the row's selection, Enter makes it the active row.
    fireEvent.keyDown(item(1), { key: " " });
    await waitFor(() => expect(item(1)).toHaveAttribute("data-selected", ""));
    fireEvent.keyDown(item(2), { key: "Enter" });
    await waitFor(() =>
      expect(item(2)).toHaveAttribute("aria-current", "true")
    );
    await waitFor(() => expect(adapter.getSearch()).toContain("active=r2"));
    expect(screen.getByTestId("active")).toHaveTextContent("r2");

    // The layout's own checkbox selects through the same selection.
    fireEvent.click(screen.getByRole("checkbox", { name: "select r3" }));
    await waitFor(() => expect(item(3)).toHaveAttribute("data-selected", ""));
    expect(item(3)).not.toHaveAttribute("aria-current");

    // A click on the item sets it; a click on a control inside it does not.
    fireEvent.click(item(4));
    await waitFor(() =>
      expect(item(4)).toHaveAttribute("aria-current", "true")
    );
    fireEvent.click(screen.getByRole("button", { name: "open r6" }));
    expect(item(6)).not.toHaveAttribute("aria-current");

    fireEvent.click(screen.getByRole("button", { name: "Table" }));
    await waitFor(() => expect(document.querySelector("table")).not.toBeNull());
    await waitFor(() => expect(adapter.getSearch()).not.toContain("view="));
    expect(adapter.getSearch()).toContain("active=r4");
  });

  it("falls back to the default mode for a mode nobody declared", async () => {
    render(<Page adapter={createMemoryAdapter("?view=gallery")} />);
    await waitFor(() => expect(document.querySelector("table")).not.toBeNull());
    expect(part("view-body")).toBeNull();
  });
});

describe("views: a host layout", () => {
  function Host({
    modes = [LIST_MODE],
    data = ROWS,
    search = "",
  }: Readonly<{
    modes?: readonly ViewModeDef<CustomLayoutRender<Invoice>>[];
    data?: readonly Invoice[];
    search?: string;
  }>) {
    return (
      <TestTable
        data={data}
        columns={COLUMNS}
        rowKey={(row) => row.id}

        forceMobile={false}
        features={[
          urlState({ adapter: createMemoryAdapter(search) }),
          views<Invoice>({ modes, defaultMode: "list" }),
        ]}
      />
    );
  }

  it("draws the rows a search matches, not the no-results state", async () => {
    const documented = {
      ...LIST_MODE,
      render: (view: CustomLayoutView<Invoice>) => {
        if (view.noResults) return <p>No matches</p>;
        return <List view={view} />;
      },
    };
    const { unmount } = render(
      <Host modes={[documented]} search="?q=Customer 1" />
    );
    expect(await screen.findByText("Customer 1")).toBeInTheDocument();
    expect(screen.queryByText("No matches")).toBeNull();
    unmount();
    render(<Host modes={[documented]} search="?q=nobody" />);
    expect(await screen.findByText("No matches")).toBeInTheDocument();
  });

  it("moves real focus by item and by line, jumps to both ends and ignores keys it does not own", async () => {
    render(<Host />);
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
    fireEvent.keyDown(item(0), { key: "x" });
    expect(document.activeElement).toBe(item(0));
    // Keys typed into a control inside the item stay with it.
    const inner = screen.getByRole("button", { name: "open r0" });
    fireEvent.keyDown(inner, { key: "ArrowRight" });
    expect(document.activeElement).toBe(item(0));
    // Space without selection composed leaves the key to the page.
    fireEvent.keyDown(item(0), { key: " " });
    expect(item(0)).not.toHaveAttribute("data-selected");
  });

  it("swaps the arrows in a right-to-left table", async () => {
    render(
      <div dir="rtl">
        <Host />
      </div>
    );
    await waitFor(() => expect(item(0)).toHaveAttribute("tabindex", "0"));
    item(0).focus();
    fireEvent.keyDown(item(0), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(item(1));
  });

  it("renders a cell exactly as the table does and warns for a key that names no column", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const seen: unknown[] = [];
    render(
      <Host
        modes={[
          {
            ...LIST_MODE,
            render: (view) => {
              seen.push(view.rows[0] && view.cell(view.rows[0], "missing"));
              return <List view={view} />;
            },
          },
        ]}
      />
    );
    await waitFor(() =>
      expect(screen.getByTestId("amount-r2")).toHaveTextContent("$30.00")
    );
    expect(seen.at(-1)).toBeNull();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining(
        'views: cell(row, "missing") names no column. Declared columns: customer, amount'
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
    const probe = {
      ...LIST_MODE,
      render: (view: CustomLayoutView<Invoice>) => {
        states.push({
          empty: view.empty,
          noResults: view.noResults,
          loading: view.loading,
          virtual: view.virtual,
        });
        return view.empty ? (
          <button type="button" onClick={view.clearSearchAndFilters}>
            {view.labels.clearAll}
          </button>
        ) : (
          <List view={view} />
        );
      },
    };
    const { unmount } = render(<Host modes={[probe]} data={[]} />);
    await waitFor(() =>
      expect(states.at(-1)).toEqual({
        empty: true,
        noResults: false,
        loading: false,
        virtual: undefined,
      })
    );
    expect(part("empty")).toBeNull();
    unmount();
    render(<Host modes={[probe]} search="?q=nobody" />);
    await waitFor(() =>
      expect(states.at(-1)).toMatchObject({ empty: true, noResults: true })
    );
    fireEvent.click(screen.getByRole("button"));
    await waitFor(() => expect(item(0)).toBeInTheDocument());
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
    render(<Host modes={[{ ...LIST_MODE, itemsPerLine: undefined }]} />);
    await waitFor(() => expect(item(0)).toHaveAttribute("tabindex", "0"));
    act(() => {
      for (const notify of observed) notify();
    });
    item(0).focus();
    fireEvent.keyDown(item(0), { key: "ArrowDown" });
    expect(document.activeElement).toBe(item(3));
  });

  /** Counts how often the items are measured; three items stand on a line. */
  function countItemReads() {
    const reads = { count: 0 };
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function (this: Element) {
        const index = this.getAttribute("data-adapttable-item-index");
        if (index !== null) reads.count += 1;
        const top = Math.floor(Number(index ?? 0) / 3) * 40;
        return DOMRect.fromRect({ x: 0, y: top, width: 100, height: 40 });
      }
    );
    return reads;
  }

  it("does not measure again when only the active row changes", async () => {
    const reads = countItemReads();
    render(<Host modes={[{ ...LIST_MODE, itemsPerLine: undefined }]} />);
    await waitFor(() => expect(item(0)).toHaveAttribute("tabindex", "0"));
    expect(reads.count).toBeGreaterThan(0);
    reads.count = 0;
    fireEvent.click(item(2));
    await waitFor(() =>
      expect(item(2)).toHaveAttribute("aria-current", "true")
    );
    expect(reads.count).toBe(0);
  });

  it("measures again when the rows change", async () => {
    const reads = countItemReads();
    const modes = [{ ...LIST_MODE, itemsPerLine: undefined }];
    const { rerender } = render(<Host modes={modes} data={ROWS} />);
    await waitFor(() => expect(item(8)).toBeInTheDocument());
    reads.count = 0;
    rerender(<Host modes={modes} data={ROWS.slice(0, 4)} />);
    await waitFor(() => expect(reads.count).toBeGreaterThan(0));
  });

  it("measures again when the host resizes its items", async () => {
    const reads = countItemReads();
    const watched = new Map<Element, () => void>();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        readonly notify: () => void;
        constructor(callback: () => void) {
          this.notify = callback;
        }
        observe(target: Element) {
          watched.set(target, this.notify);
        }
        unobserve(target: Element) {
          watched.delete(target);
        }
        disconnect() {
          watched.clear();
        }
      }
    );
    render(<Host modes={[{ ...LIST_MODE, itemsPerLine: undefined }]} />);
    await waitFor(() => expect(watched.has(item(0))).toBe(true));
    reads.count = 0;
    act(() => watched.get(item(0))?.());
    expect(reads.count).toBeGreaterThan(0);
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

/** jsdom has no layout: a 400px box, 40px lines, items 304px wide by default. */
function stubLayout(lineWidth: () => number, itemWidth = () => 304) {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      const name = this.getAttribute("data-adapttable-part");
      const widths: Readonly<Record<string, number>> = {
        "view-item": itemWidth(),
        "view-line": lineWidth(),
      };
      const width = widths[name ?? ""] ?? 960;
      const height = name === "view-body" ? 400 : 40;
      return DOMRect.fromRect({ x: 0, y: 0, width, height });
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
      unobserve(target: Element) {
        this.entry.targets = this.entry.targets.filter(
          (watched) => watched !== target
        );
      }
      disconnect() {
        this.entry.targets = [];
      }
    }
  );
  // Only the layout's own observer: the virtualizer's reads entries. A browser
  // reports a watched element that left the page as well ("gone").
  return (resized: "view-items" | "view-item" | "gone" = "view-items") => {
    const isPart = (target: Element, name: string) =>
      target.isConnected &&
      target.getAttribute("data-adapttable-part") === name;
    for (const { notify, targets } of observed) {
      if (!targets.some((target) => isPart(target, "view-items"))) continue;
      const reports = targets.some((target) =>
        resized === "gone" ? !target.isConnected : isPart(target, resized)
      );
      if (reports) notify();
    }
  };
}

describe("views: a windowed host layout", () => {
  afterEach(() => {
    scrollStub.restore();
  });

  const MANY: Invoice[] = Array.from({ length: 2000 }, (_, index) => ({
    id: `r${String(index)}`,
    customer: `Customer ${String(index)}`,
    amount: index,
  }));

  function Lines({ view }: Readonly<{ view: CustomLayoutView<Invoice> }>) {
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
    options: {
      readonly limit?: number;
      /** Items on a line, or measured from the drawn lines. */
      readonly itemsPerLine?: number | "measured";
      readonly data?: readonly Invoice[];
      readonly rowKey?: (row: Invoice) => string;
      readonly features?: readonly TableFeature<Invoice>[];
    } = {}
  ) {
    const {
      limit,
      itemsPerLine = 3,
      data = MANY,
      rowKey = (row) => row.id,
      features = [],
    } = options;
    const perLine = itemsPerLine === "measured" ? {} : { itemsPerLine };
    return (
      <TestTable
        data={data}
        columns={COLUMNS}
        rowKey={rowKey}

        forceMobile={false}
        paginationMode="infinite"
        maxHeight={400}
        defaults={limit === undefined ? undefined : { limit }}
        features={[
          virtualize(),
          ...features,
          views<Invoice>({
            defaultMode: "lines",
            modes: [
              {
                key: "lines",
                label: "Lines",
                ...perLine,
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

  it("windows 2,000 rows into lines, pages by a screen and focuses the last row's item with End", async () => {
    stubLayout(() => 960);
    let latest: CustomLayoutView<Invoice> | undefined;
    render(linesTable((view) => (latest = view), { limit: 2000 }));
    await waitFor(() => expect(part("view-line")).not.toBeNull());
    expect(latest?.rows).toHaveLength(2000);
    expect(latest?.virtual?.perLine).toBe(3);
    expect(part("view-body")).toHaveStyle({ overflow: "auto" });
    const drawn = () =>
      document.querySelectorAll("[data-adapttable-part='view-item']").length;
    expect(drawn()).toBeGreaterThan(0);
    expect(drawn()).toBeLessThan(200);
    item(0).focus();
    // A 400px box of 40px lines is ten lines: thirty items.
    fireEvent.keyDown(item(0), { key: "PageDown" });
    await waitFor(() => expect(document.activeElement).toBe(item(30)));
    fireEvent.keyDown(item(30), { key: "End" });
    await waitFor(() => expect(document.activeElement).toBe(item(1999)));
    expect(drawn()).toBeLessThan(200);
    act(() => latest?.virtual?.scrollToIndex(0));
    await waitFor(() => expect(item(0)).toBeInTheDocument());
  });

  it("prints every line, and goes back to its window after", async () => {
    stubLayout(() => 960);
    render(linesTable(() => undefined, { limit: 600 }));
    const drawn = () =>
      document.querySelectorAll("[data-adapttable-part='view-item']").length;
    await waitFor(() => expect(drawn()).toBeGreaterThan(0));
    expect(drawn()).toBeLessThan(200);
    act(() => {
      window.dispatchEvent(new Event("beforeprint"));
      // `window.print()` reads the page as soon as its listeners return.
      expect(drawn()).toBe(600);
    });
    act(() => {
      window.dispatchEvent(new Event("afterprint"));
    });
    // A print asks for no further page.
    expect(drawn()).toBeLessThan(200);
  });

  it("lets Tab enter the list when the item it left is scrolled out of the window", async () => {
    stubLayout(() => 960);
    let latest: CustomLayoutView<Invoice> | undefined;
    render(linesTable((view) => (latest = view), { limit: 2000 }));
    await waitFor(() => expect(part("view-line")).not.toBeNull());
    act(() => latest?.virtual?.scrollToIndex(1500));
    await waitFor(() => {
      expect(
        document.querySelector("[data-adapttable-item-index='0']")
      ).toBeNull();
      expect(part("view-item")).not.toBeNull();
    });
    expect(
      document.querySelectorAll(
        "[data-adapttable-part='view-item'][tabindex='0']"
      )
    ).toHaveLength(1);
  });

  it("reads the drawn rows alone when the focus moves", async () => {
    stubLayout(() => 960);
    const rowKey = vi.fn((row: Invoice) => row.id);
    let latest: CustomLayoutView<Invoice> | undefined;
    render(linesTable((view) => (latest = view), { limit: 2000, rowKey }));
    await waitFor(() => expect(latest?.virtual?.lines).not.toHaveLength(0));
    item(0).focus();
    rowKey.mockClear();
    fireEvent.keyDown(item(0), { key: "ArrowRight" });
    await waitFor(() => expect(document.activeElement).toBe(item(1)));
    // One key for each of the 667 lines would come on top.
    expect(rowKey.mock.calls.length).toBeLessThan(600);
  });

  it("loads the next page when the window reaches the last line", async () => {
    stubLayout(() => 960);
    const counts: number[] = [];
    render(linesTable((view) => counts.push(view.rows.length)));
    await waitFor(() => expect(part("view-line")).not.toBeNull());
    const first = counts[0] ?? 0;
    expect(first).toBeLessThan(2000);
    await waitFor(() => expect(counts.at(-1)).toBeGreaterThan(first));
  });

  it("measures items per line from the line's width and re-keys on a narrower container", async () => {
    let width = 960;
    const resize = stubLayout(() => width);
    const seen: number[] = [];
    render(
      linesTable((view) => seen.push(view.virtual?.perLine ?? 0), {
        itemsPerLine: "measured",
        data: MANY.slice(0, 30),
      })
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

  it("measures the items a scroll has drawn when the host resizes them", async () => {
    let width = 304;
    const resize = stubLayout(
      () => 960,
      () => width
    );
    let latest: CustomLayoutView<Invoice> | undefined;
    render(
      linesTable((view) => (latest = view), {
        itemsPerLine: "measured",
        limit: 2000,
      })
    );
    await waitFor(() => expect(latest?.virtual?.perLine).toBe(3));
    act(() => latest?.virtual?.scrollToIndex(1500));
    await waitFor(() =>
      expect(
        document.querySelector("[data-adapttable-item-index='0']")
      ).toBeNull()
    );
    act(() => resize("gone"));
    width = 470;
    act(() => resize("view-item"));
    await waitFor(() => expect(latest?.virtual?.perLine).toBe(2));
  });
});
