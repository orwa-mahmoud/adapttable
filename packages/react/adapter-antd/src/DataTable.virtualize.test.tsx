/** Mobile-card windowing: the card list renders only the virtual slice. */
import { createMemoryAdapter, useFrontendData } from "@adapttable/react";
import {
  KEYED_WINDOW,
  type KeyedWindowSlotProps,
  slotRender,
  type TableFeature,
} from "@adapttable/react/adapter";
import { virtualize as bareVirtualize } from "@adapttable/react/features";
import { act, render, within } from "@testing-library/react";
import { ConfigProvider } from "antd";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "./data-table.test-utils";
import type { ColumnDef } from "./index";
import { virtualize } from "./virtualize";

interface Row {
  id: string;
  name: string;
  city: string;
}

// Far more rows than any virtual window, so a windowed render is unmistakably
// bounded well below the source count.
const ROWS: Row[] = Array.from({ length: 50 }, (_, i) => ({
  id: String(i),
  name: `Name ${i}`,
  city: `City ${i}`,
}));

const columns: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (r) => r.name },
  { key: "city", header: "City", accessor: (r) => r.city },
];

/**
 * jsdom has no layout, so a real virtualizer materializes no window. antd asks
 * for its card window through `KEYED_WINDOW`, which only `virtualize` fills —
 * so a feature that fills the same slot with a fixed slice drives the windowed
 * path exactly as the real one does, and the seam itself is what is under test.
 */
function fixedWindow<TRow>(options: {
  from: number;
  count: number;
  paddingTop: number;
  paddingBottom: number;
  measureElement: (node: Element | null) => void;
}): TableFeature<TRow> {
  return {
    id: "virtualize",
    apply: () => ({ virtualize: true }),
    renders: [
      slotRender(KEYED_WINDOW, ({ children }: KeyedWindowSlotProps) =>
        children({
          enabled: true,
          indices: Array.from(
            { length: options.count },
            (_, i) => options.from + i
          ),
          paddingTop: options.paddingTop,
          paddingBottom: options.paddingBottom,
          measureElement: options.measureElement,
        })
      ),
    ],
  };
}

let adapter: ReturnType<typeof createMemoryAdapter>;

function mount(
  override: Partial<Omit<Parameters<typeof DataTable<Row>>[0], "mode">> = {},
  url = ""
) {
  adapter = createMemoryAdapter(url);
  function Harness() {
    const source = useFrontendData<Row>({
      data: ROWS,
      urlAdapter: adapter,
      columns,
      paginationMode: "infinite",
      defaults: { limit: 100 },
    });
    return (
      <DataTable
        source={source}
        columns={columns}
        rowKey={(r) => r.id}
        {...override}
      />
    );
  }
  return render(
    <ConfigProvider>
      <Harness />
    </ConfigProvider>
  );
}

/** The card list `<ul>`, scoping card queries away from toolbar controls. */
function cardList(container: HTMLElement): HTMLElement {
  const list = container.querySelector<HTMLElement>(
    '[data-adapttable-part="cards"]'
  );
  expect(list).not.toBeNull();
  return list!;
}

describe("<DataTable> (Ant Design) mobile card windowing", () => {
  it("renders only the virtual slice, bracketed by top and bottom spacers", () => {
    const measureElement = vi.fn();
    // A 10-card window out of 50 source rows, with rows above and below it.
    const WINDOW = 10;
    const { container } = mount({
      forceMobile: true,
      features: [
        fixedWindow<Row>({
          from: 5,
          count: WINDOW,
          paddingTop: 320,
          paddingBottom: 2400,
          measureElement,
        }),
      ],
    });
    const list = cardList(container);
    const items = within(list).getAllByRole("listitem");
    // Only the windowed cards render — far fewer than the 50 source rows.
    expect(items).toHaveLength(WINDOW);
    expect(items.length).toBeLessThan(30);
    // Each rendered card carries its ORIGINAL source index for measurement.
    expect(items[0]).toHaveAttribute("data-index", "5");
    expect(within(list).getByText("Name 5")).toBeInTheDocument();
    // The virtualizer measures every rendered card.
    expect(measureElement).toHaveBeenCalled();
    // A top and a bottom spacer reserve the off-window scroll height.
    const spacers = Array.from(list.children).filter((el) =>
      el.hasAttribute("aria-hidden")
    );
    expect(spacers).toHaveLength(2);
  });

  it("renders every card when virtualize is off (no windowing)", () => {
    const { container } = mount({ forceMobile: true });
    const list = cardList(container);
    // The real hook stays disabled, so all 50 source rows render as cards.
    expect(within(list).getAllByRole("listitem")).toHaveLength(50);
  });
});

/**
 * antd's own virtualizer draws the body as a div grid — its rows are `<div>`s,
 * not `<tr>`s. Naming that body `tbody` on a `<tbody>` element puts a table
 * section inside antd's holder div and div rows inside a table section: invalid
 * both ways, and React says so at runtime. The part name still has to land, so
 * it lands on the element antd actually renders.
 */
describe("<DataTable> (Ant Design) virtual table body", () => {
  const bodyPart = (container: HTMLElement) => {
    const parts = container.querySelectorAll('[data-adapttable-part="tbody"]');
    expect(parts).toHaveLength(1);
    return parts[0]!;
  };

  it("names a div when antd virtualizes the body", () => {
    const { container } = mount({ virtualize: true });
    expect(bodyPart(container).tagName).toBe("DIV");
    // The invalid nesting this guards: no table section inside the holder.
    expect(container.querySelector("tbody")).toBeNull();
  });

  it("names the real tbody when it is not virtualized", () => {
    const { container } = mount();
    expect(bodyPart(container).tagName).toBe("TBODY");
  });

  it("keeps the tbody when grouping turns antd's virtualizer off", () => {
    // Grouping and antd's virtual mode are mutually exclusive, so the body is
    // a real section again even with `virtualize` asked for.
    const { container } = mount({ virtualize: true, groupBy: "city" });
    expect(bodyPart(container).tagName).toBe("TBODY");
  });
});

describe("the desktop table antd scrolls itself", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const part = (name: string) =>
    document.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);

  /** A windowed table that holds its first ten rows. */
  function mountWindowed() {
    let source: ReturnType<typeof useFrontendData<Row>> | undefined;
    const urlAdapter = createMemoryAdapter("");
    const features = [bareVirtualize({ estimateRowSize: 48 })];
    function Harness() {
      source = useFrontendData<Row>({
        data: ROWS,
        urlAdapter,
        columns,
        paginationMode: "infinite",
        defaults: { limit: 10 },
      });
      return (
        <DataTable
          source={source}
          columns={columns}
          rowKey={(r) => r.id}
          maxHeight={200}
          features={features}
        />
      );
    }
    render(<Harness />);
    return () => source!;
  }

  it("draws no page-level load-more and keeps its header as rows arrive", () => {
    const source = mountWindowed();
    expect(source().hasNextPage).toBe(true);
    expect(part("load-more")).toBeNull();
    const header = part("header-cell");
    expect(header).not.toBeNull();
    act(() => source().fetchNextPage());
    expect(source().rows).toHaveLength(20);
    expect(part("header-cell")).toBe(header);
  });

  it("loads rows until they fill the box, and none while it is hidden", () => {
    const watching = new Map<ResizeObserver, Set<Element>>();
    const tell = new Map<ResizeObserver, () => void>();
    vi.stubGlobal(
      "ResizeObserver",
      class implements ResizeObserver {
        constructor(callback: ResizeObserverCallback) {
          watching.set(this, new Set());
          tell.set(this, () => callback([], this));
        }
        observe(element: Element): void {
          watching.get(this)?.add(element);
        }
        unobserve(element: Element): void {
          watching.get(this)?.delete(element);
        }
        disconnect(): void {
          watching.get(this)?.clear();
        }
      }
    );
    const source = mountWindowed();
    const scroller = part("tbody")!;
    const measured = (clientHeight: number, scrollHeight: number) => {
      Object.defineProperties(scroller, {
        clientHeight: { configurable: true, value: clientHeight },
        scrollHeight: { configurable: true, value: scrollHeight },
      });
      act(() => {
        for (const [observer, elements] of [...watching])
          if (elements.has(scroller)) tell.get(observer)?.();
      });
    };

    measured(0, 0);
    expect(source().rows).toHaveLength(10);
    measured(480, 480);
    expect(source().rows).toHaveLength(20);
    measured(600, 960);
    expect(source().rows).toHaveLength(20);
  });
});

describe("endless rows in a box antd or the card list scrolls", () => {
  const LIMIT = 5;
  const ROW_HEIGHT = 50;
  const BOX_HEIGHT = 300;
  let shown = 0;
  const isBox = (element: HTMLElement) =>
    element.matches(".ant-table-body, .ant-table-tbody-virtual-holder") ||
    element.style.maxHeight === `${String(BOX_HEIGHT)}px`;
  /** An observer that reports what it watches as soon as it watches it. */
  const reporting = (entry: object) =>
    class {
      #live = true;
      readonly #report: (entries: object[]) => void;
      constructor(report: (entries: object[]) => void) {
        this.#report = report;
      }
      observe(target: Element) {
        setTimeout(() => {
          if (this.#live) this.#report([{ ...entry, target }]);
        });
      }
      unobserve() {
        return undefined;
      }
      disconnect() {
        this.#live = false;
      }
    };
  /** Long enough for a runaway to load every page. */
  const settle = () =>
    act(async () => {
      await new Promise((resolve) => {
        setTimeout(resolve, 100);
      });
    });

  beforeEach(() => {
    // A marker below the box never leaves the view.
    vi.stubGlobal("IntersectionObserver", reporting({ isIntersecting: true }));
    vi.stubGlobal("ResizeObserver", reporting({ borderBoxSize: [] }));
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(
      function (this: HTMLElement) {
        return isBox(this) ? Math.min(shown * ROW_HEIGHT, BOX_HEIGHT) : 0;
      }
    );
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(
      function (this: HTMLElement) {
        return isBox(this) ? shown * ROW_HEIGHT : 0;
      }
    );
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it.each<[string, boolean, readonly TableFeature<Row>[]]>([
    ["the plain table", false, []],
    ["the virtual table", false, [virtualize()]],
    ["the cards", true, []],
    ["the windowed cards", true, [virtualize()]],
  ])("fills %s and stops", async (_, forceMobile, features) => {
    const urlAdapter = createMemoryAdapter("");
    function Harness() {
      const source = useFrontendData<Row>({
        data: ROWS,
        urlAdapter,
        columns,
        paginationMode: "infinite",
        defaults: { limit: LIMIT },
      });
      shown = source.rows.length;
      return (
        <DataTable
          source={source}
          columns={columns}
          rowKey={(r) => r.id}
          maxHeight={BOX_HEIGHT}
          forceMobile={forceMobile}
          features={features}
        />
      );
    }
    render(<Harness />);
    expect(shown).toBe(LIMIT);
    await settle();
    // The first page leaves the box short, so more follow until it scrolls.
    expect(shown * ROW_HEIGHT).toBeGreaterThan(BOX_HEIGHT);
    expect(shown).toBeLessThan(ROWS.length / 2);
  });
});
