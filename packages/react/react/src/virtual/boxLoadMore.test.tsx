/**
 * Endless rows inside a `maxHeight` box.
 *
 * The box never grows, so a marker below it stays in view: here it always
 * reports itself visible, as a browser does. The rows must load by the box's
 * own scrolling, a page at a time.
 */
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import { useTableFeatures } from "../features/featureHost";
import { FeatureProviders } from "../features/providers";
import type { TableFeature } from "../features/tableFeature";
import { tree } from "../features/tree";
import { virtualize } from "../features/virtualize";
import {
  type KitTable,
  type KitTableProps,
  TableComposition,
} from "../kit/tableComposition";
import { views } from "../views/views";

interface Row {
  readonly id: string;
  readonly parent?: string;
}

const PAGE = 20;
const ROW_HEIGHT = 40;
const BOX_HEIGHT = 200;
const ROWS: Row[] = Array.from({ length: 300 }, (_, index) => ({
  id: `r${String(index)}`,
}));
const COLUMNS: ColumnDef<Row>[] = [
  { key: "id", header: "Id", accessor: (row) => row.id },
];

const KIT: KitTable = {
  Frame: ({ rootProps, rootRef, main, loadMore, rowCount }) => (
    <div ref={rootRef} {...rootProps}>
      {main}
      {loadMore ? <div ref={loadMore.ref} data-testid="marker" /> : null}
      <output>{rowCount}</output>
    </div>
  ),
  toolbar: () => null,
  body: (view, _offset, props) => (
    <div
      data-testid="box"
      ref={view.tableProps.virtualScrollRef}
      style={{ maxHeight: props.maxHeight }}
    />
  ),
  skeleton: () => null,
  empty: () => null,
  error: () => null,
  footer: () => null,
};

function Table(incoming: Readonly<KitTableProps<Row>>): ReactNode {
  const props = useTableFeatures(incoming);
  return (
    <FeatureProviders props={props}>
      <TableComposition<Row> props={props} kit={KIT} />
    </FeatureProviders>
  );
}

function show(props: Partial<KitTableProps<Row>>): void {
  render(
    <Table
      {...({
        data: ROWS,
        columns: COLUMNS,
        rowKey: (row: Row) => row.id,
        urlSync: false,
        forceMobile: false,
        paginationMode: "infinite",
        defaults: { limit: PAGE },
        ...props,
      } as KitTableProps<Row>)}
    />
  );
}

const loaded = (): number => Number(screen.getByRole("status").textContent);

/** Long enough for a runaway to load every page. */
const settle = () =>
  act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 100);
    });
  });

/** An observer that reports what it watches as soon as it watches it. */
function reporting(entry: object) {
  return class {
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
}

const boxed = (element: HTMLElement): boolean => element.style.maxHeight !== "";

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", reporting({ isIntersecting: true }));
  vi.stubGlobal("ResizeObserver", reporting({ borderBoxSize: [] }));
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(
    function (this: HTMLElement) {
      return boxed(this) ? BOX_HEIGHT : 0;
    }
  );
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(
    BOX_HEIGHT
  );
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(
    function (this: HTMLElement) {
      return boxed(this) ? loaded() * ROW_HEIGHT : 0;
    }
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const lines = views<Row>({
  defaultMode: "lines",
  modes: [
    {
      key: "lines",
      label: "Lines",
      itemsPerLine: 1,
      estimateLineSize: ROW_HEIGHT,
      render: (view) => <div {...view.containerProps} />,
    },
  ],
});

it.each<[string, string, readonly TableFeature<Row>[]]>([
  ["a plain body", "scroll-box", []],
  ["a body whose window is off", "scroll-box", [virtualize(false)]],
  ["a host layout", "view-body", [virtualize(false), lines]],
])("loads a page as the box of %s is scrolled", async (_, name, features) => {
  show({ maxHeight: BOX_HEIGHT, features });
  await settle();
  expect(loaded()).toBe(PAGE);

  const box = document.querySelector(`[data-adapttable-part="${name}"]`);
  if (box === null) throw new Error("the box is not drawn");
  box.scrollTop = PAGE * ROW_HEIGHT - BOX_HEIGHT;
  act(() => {
    box.dispatchEvent(new Event("scroll"));
  });
  await settle();
  expect(loaded()).toBe(PAGE * 2);
});

it("fills a box its first page leaves short, and stops there", async () => {
  show({ maxHeight: BOX_HEIGHT, defaults: { limit: 2 } });
  await settle();
  const height = loaded() * ROW_HEIGHT;
  expect(height).toBeGreaterThan(BOX_HEIGHT);
  expect(height).toBeLessThan(BOX_HEIGHT * 3);
});

it("loads by the marker while the page scrolls", async () => {
  show({ data: ROWS.slice(0, 60) });
  await settle();
  expect(loaded()).toBe(60);
});

it("loads a host layout's rows past the count a table windows from", async () => {
  show({ maxHeight: BOX_HEIGHT, forceMobile: true, features: [lines] });
  await waitFor(() => expect(loaded()).toBe(ROWS.length));
});

it("stops when a page only adds rows under a closed one", async () => {
  const branch = ROWS.map((row, index) =>
    index === 0 ? row : { ...row, parent: "r0" }
  );
  show({
    data: branch,
    features: [tree<Row>({ getParentId: (row) => row.parent })],
  });
  await settle();
  expect(loaded()).toBeLessThanOrEqual(PAGE * 2);
  expect(screen.getByTestId("marker")).toBeInTheDocument();
});
