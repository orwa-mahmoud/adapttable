import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import { ChromeBodyGate } from "../features/chromeBodyGate";
import { ChromeExtrasGate } from "../features/chromeExtrasGate";
import { FeatureProviders } from "../features/providers";
import {
  applyTableFeatures,
  type TableFeature,
} from "../features/tableFeature";
import { virtualize } from "../features/virtualize";
import { testCards } from "../internal/testCards.test-utils";
import { useFrontendData } from "../source/useFrontendData";
import { createMemoryAdapter } from "../url/adapter";
import { useTableChrome } from "../useTableChrome";
import { views } from "../views/views";
import { AutoWindow } from "./AutoWindow";
import type { ChromeBodyData } from "./chromeBodyShared";
import type { LoadedWindow } from "./windowLoader";

/** The row count these tables window from, read by the mock below. */
const FROM = vi.hoisted(() => 50);

vi.mock(import("@adapttable/core/binding"), async (original) => {
  const actual = await original();
  const counts = { desktop: FROM, mobile: FROM };
  return {
    ...actual,
    windowByDefault: (input) =>
      actual.windowByDefault(input, {
        react: counts,
        vue: counts,
        angular: counts,
      }),
  };
});

/** The window's request, answered when a test says so. */
const loader = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  const window: unknown = undefined;
  return {
    window,
    requests: 0,
    listeners,
    answer(next: unknown) {
      this.window = next;
      listeners.forEach((listener) => listener());
    },
  };
});

vi.mock(import("./windowLoader"), () => ({
  loadedWindow: () => loader.window as LoadedWindow,
  serverWindow: () => undefined,
  onWindowLoaded: (listener: () => void) => {
    loader.listeners.add(listener);
    return () => {
      loader.listeners.delete(listener);
    };
  },
  loadWindow: () => {
    loader.requests += 1;
  },
}));

interface Row {
  id: string;
  name: string;
}

const ROW_HEIGHT = 40;
const BOX_HEIGHT = 400;
const makeRows = (count: number): Row[] =>
  Array.from({ length: count }, (_, index) => ({
    id: String(index),
    name: `Row ${String(index)}`,
  }));
const MANY = makeRows(200);
const COLUMNS: ColumnDef<Row>[] = [{ key: "name", header: "Name" }];

interface TableOptions {
  readonly data?: Row[];
  readonly columns?: ColumnDef<Row>[];
  readonly features?: readonly TableFeature<Row>[];
  readonly maxHeight?: number;
  readonly windowsLongLists?: boolean;
  readonly phone?: boolean;
}

function Rows({
  body,
  phone,
}: {
  readonly body: ChromeBodyData<Row>;
  readonly phone: boolean;
}): ReactNode {
  const { virtualization } = body;
  const rows = virtualization.enabled
    ? virtualization.rows
    : (body.preparedRows ?? virtualization.rows);
  return (
    <div data-testid="box" ref={body.virtualScrollRef}>
      <div data-adapttable-part={phone ? "cards" : "tbody"}>
        <div style={{ height: virtualization.paddingTop }} />
        {rows.map(({ row, key, index }) => (
          <div
            key={key}
            data-index={index}
            data-row-id={key}
            data-adapttable-part={phone ? "card" : "row"}
          >
            <input aria-label={row.name} />
          </div>
        ))}
        <div
          data-testid="space-below"
          style={{ height: virtualization.paddingBottom }}
        />
      </div>
    </div>
  );
}

function Table({
  data = MANY,
  columns = COLUMNS,
  features = [],
  maxHeight,
  windowsLongLists = true,
  phone = false,
}: TableOptions): ReactNode {
  const applied = applyTableFeatures({ features });
  return (
    <FeatureProviders props={applied}>
      <Inner
        applied={applied}
        data={data}
        columns={columns}
        maxHeight={maxHeight}
        windowsLongLists={windowsLongLists}
        phone={phone}
      />
    </FeatureProviders>
  );
}

// The first load holds every row, so the row count is the test's to choose.
const EVERY_ROW = { limit: 500 };
const adapter = createMemoryAdapter("");
const rowKey = (row: Row): string => row.id;

function Inner({
  applied,
  data,
  columns,
  maxHeight,
  windowsLongLists,
  phone,
}: Required<Pick<TableOptions, "data" | "columns" | "phone">> &
  Pick<TableOptions, "maxHeight" | "windowsLongLists"> & {
    readonly applied: object;
  }): ReactNode {
  const source = useFrontendData<Row>({
    data,
    columns,
    urlAdapter: adapter,
    defaults: EVERY_ROW,
    paginationMode: "infinite",
  });
  const props = {
    ...applied,
    source,
    columns,
    rowKey,
    maxHeight,
    forceMobile: phone,
  };
  const base = useTableChrome<Row>(props);
  return (
    <div ref={base.rootRef}>
      <ChromeExtrasGate chrome={base} props={props}>
        {(chrome) => (
          <ChromeBodyGate
            chrome={chrome}
            props={props}
            windowsLongLists={windowsLongLists}
          >
            {(body) =>
              // As in every kit, the empty message is drawn in place of the box.
              chrome.body === "empty" ? (
                <p>No rows</p>
              ) : (
                <Rows body={body} phone={phone} />
              )
            }
          </ChromeBodyGate>
        )}
      </ChromeExtrasGate>
    </div>
  );
}

const drawn = (): HTMLElement[] =>
  Array.from(
    document.querySelectorAll<HTMLElement>('[data-adapttable-part="row"]')
  );
const windowArrives = (): void => {
  act(() => {
    loader.answer(AutoWindow);
  });
};

beforeEach(() => {
  loader.window = undefined;
  loader.requests = 0;
  // A layout for the window to read: a box of ten rows, each row its height.
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(
    BOX_HEIGHT
  );
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(320);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      const top = Number(this.getAttribute("data-index") ?? 0) * ROW_HEIGHT;
      return new DOMRect(0, top, 320, ROW_HEIGHT);
    }
  );
  Element.prototype.scrollTo = function (this: Element, options) {
    if (typeof options === "object") this.scrollTop = options.top ?? 0;
  };
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("a long table that composed no window", () => {
  it("asks for the window once its rows are many, and not before", () => {
    const { rerender } = render(<Table data={makeRows(FROM - 1)} />);
    expect(loader.requests).toBe(0);
    expect(drawn()).toHaveLength(FROM - 1);
    rerender(<Table data={makeRows(FROM)} />);
    expect(loader.requests).toBe(1);
  });

  it("draws a first screenful while the window loads, with space for the rest", () => {
    render(<Table />);
    expect(drawn().length).toBeGreaterThan(10);
    expect(drawn().length).toBeLessThan(FROM);
    expect(drawn()[0]).toHaveAttribute("data-row-id", "0");
    expect(
      Number.parseFloat(screen.getByTestId("space-below").style.height)
    ).toBeGreaterThan(0);
  });

  it("keeps the focused field, its text and its selection when the window arrives", () => {
    render(<Table maxHeight={BOX_HEIGHT} />);
    const field = screen.getByLabelText<HTMLInputElement>("Row 2");
    field.focus();
    fireEvent.change(field, { target: { value: "half typed" } });
    field.setSelectionRange(2, 6);
    windowArrives();
    expect(screen.getByLabelText("Row 2")).toBe(field);
    expect(field).toHaveFocus();
    expect(field).toHaveValue("half typed");
    expect([field.selectionStart, field.selectionEnd]).toEqual([2, 6]);
  });

  it("keeps the scroll position when the window arrives, and draws the rows there", () => {
    render(<Table maxHeight={BOX_HEIGHT} />);
    const box = screen.getByTestId("box");
    box.scrollTop = 100 * ROW_HEIGHT;
    windowArrives();
    expect(screen.getByTestId("box")).toBe(box);
    expect(box.scrollTop).toBe(100 * ROW_HEIGHT);
    // The rows drawn before said how tall a row is, so row 100 is at the top.
    expect(screen.getByLabelText("Row 100")).toBeInTheDocument();
    expect(screen.queryByLabelText("Row 0")).toBeNull();
  });

  it("windows a phone's cards by the height of the ones on the page", () => {
    render(<Table phone features={[testCards()]} maxHeight={BOX_HEIGHT} />);
    screen.getByTestId("box").scrollTop = 100 * ROW_HEIGHT;
    windowArrives();
    expect(screen.getByLabelText("Row 100")).toBeInTheDocument();
    expect(screen.queryByLabelText("Row 0")).toBeNull();
  });

  it("windows a second table whose window is there from the start", () => {
    loader.window = AutoWindow;
    render(<Table maxHeight={BOX_HEIGHT} />);
    const box = screen.getByTestId("box");
    box.scrollTop = 100 * ROW_HEIGHT;
    fireEvent.scroll(box);
    expect(screen.queryByLabelText("Row 0")).toBeNull();
    expect(drawn().length).toBeLessThan(FROM);
  });

  it("draws every row again when the list gets short", () => {
    const { rerender } = render(<Table maxHeight={BOX_HEIGHT} />);
    windowArrives();
    expect(drawn().length).toBeLessThan(FROM);
    rerender(<Table maxHeight={BOX_HEIGHT} data={makeRows(FROM - 1)} />);
    expect(drawn()).toHaveLength(FROM - 1);
  });

  it("windows the new scroll box after the list was empty", () => {
    // A box that left the page has no layout.
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
      function (this: HTMLElement) {
        return this.isConnected ? BOX_HEIGHT : 0;
      }
    );
    const { rerender } = render(<Table maxHeight={BOX_HEIGHT} />);
    windowArrives();
    rerender(<Table maxHeight={BOX_HEIGHT} data={[]} />);
    expect(screen.queryByTestId("box")).toBeNull();
    rerender(<Table maxHeight={BOX_HEIGHT} />);
    const box = screen.getByTestId("box");
    box.scrollTop = 100 * ROW_HEIGHT;
    fireEvent.scroll(box);
    expect(screen.queryByLabelText("Row 0")).toBeNull();
    expect(drawn().length).toBeLessThan(FROM);
  });

  it("draws every row when the window's code does not load", () => {
    render(<Table />);
    act(() => {
      loader.answer("failed");
    });
    expect(drawn()).toHaveLength(MANY.length);
  });

  it.each([false, true])(
    "prints every row, and goes back to a few after (window loaded: %s)",
    (arrived) => {
      render(<Table maxHeight={BOX_HEIGHT} />);
      if (arrived) windowArrives();
      act(() => {
        window.dispatchEvent(new Event("beforeprint"));
      });
      expect(drawn()).toHaveLength(MANY.length);
      act(() => {
        window.dispatchEvent(new Event("afterprint"));
      });
      expect(drawn().length).toBeLessThan(FROM);
    }
  );

  it("keeps the server's rows until the window arrives", () => {
    const table = <Table maxHeight={BOX_HEIGHT} />;
    const host = document.createElement("div");
    const recoverable = vi.fn();
    host.innerHTML = renderToString(table);
    document.body.append(host);
    const first = screen.getByLabelText("Row 0");
    let root: Root | undefined;
    try {
      act(() => {
        root = hydrateRoot(host, table, { onRecoverableError: recoverable });
      });
      expect(drawn()).toHaveLength(MANY.length);
      expect(screen.getByLabelText("Row 0")).toBe(first);
      windowArrives();
      expect(drawn().length).toBeLessThan(FROM);
      expect(screen.getByLabelText("Row 0")).toBe(first);
      expect(recoverable).not.toHaveBeenCalled();
    } finally {
      act(() => root?.unmount());
      host.remove();
    }
  });
});

describe("a long table that never windows by itself", () => {
  const everyRow = (options: TableOptions): void => {
    loader.window = AutoWindow;
    render(<Table {...options} />);
    expect(drawn()).toHaveLength(MANY.length);
    expect(loader.requests).toBe(0);
  };

  it("has virtualize(false)", () => {
    everyRow({ features: [virtualize(false)] });
  });

  it("has a column whose cells span rows", () => {
    everyRow({ columns: [{ key: "name", header: "Name", rowSpan: 2 }] });
  });

  it("is drawn by a layout of the host's own", () => {
    const lines = views<Row>({
      defaultMode: "lines",
      modes: [{ key: "lines", label: "Lines", render: () => null }],
    });
    everyRow({ features: [lines] });
  });

  it("is drawn by a kit that does not say it draws a window", () => {
    everyRow({ windowsLongLists: false });
  });
});
