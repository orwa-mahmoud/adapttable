/** Gap-fill: footer prev, clear-all link, bulk clear, icon actions, virtualization. */
import { createMemoryAdapter, useFrontendData } from "@adapttable/react";
import type * as AdapterModule from "@adapttable/react/adapter";
import {
  TableComposition,
  type VirtualTableRow,
} from "@adapttable/react/adapter";
import { Theme } from "@radix-ui/themes";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { cardsInWindow } from "../../react/test/kit/cardsInWindow";
import { cards } from "./cards";
import { DataTable } from "./data-table.test-utils";
import type { ColumnDef } from "./index";

interface Row {
  id: string;
  name: string;
}
const ROWS: Row[] = [
  { id: "a", name: "Alice" },
  { id: "b", name: "Bob" },
];
const columns: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (r) => r.name, sortable: true },
];

vi.mock("@adapttable/react/adapter", async (importOriginal) => {
  const actual = await importOriginal<typeof AdapterModule>();
  return {
    ...actual,
    TableComposition: vi.fn(actual.TableComposition),
  };
});

const actualCore = await vi.importActual<typeof AdapterModule>(
  "@adapttable/react/adapter"
);

let adapter: ReturnType<typeof createMemoryAdapter>;

beforeEach(() => {
  // Default: delegate to the real shell so non-virtual tests run untouched.
  vi.mocked(TableComposition).mockImplementation(actualCore.TableComposition);
});

/**
 * Force a controlled virtual window by overriding the `tableProps` the kit's
 * body receives — the body renderers read `rowEntries` exactly as from a real
 * virtualizer.
 */
function mockBodyData(rows: VirtualTableRow<Row>[], padding: number) {
  vi.mocked(TableComposition).mockImplementation(({ props, kit }) =>
    actualCore.TableComposition({
      props,
      kit: {
        ...kit,
        body: (view, headerOffset, tableProps) =>
          kit.body(
            {
              ...view,
              tableProps: {
                ...view.tableProps,
                rowEntries: rows as never,
                paddingTop: padding,
                paddingBottom: padding,
                measureElement: vi.fn(),
              },
            },
            headerOffset,
            tableProps
          ),
      },
    })
  );
}

function mount(
  override: Partial<Omit<Parameters<typeof DataTable<Row>>[0], "mode">> = {},
  url = "",
  mode: "paged" | "infinite" = "paged"
) {
  adapter = createMemoryAdapter(url);
  function Harness() {
    const source = useFrontendData<Row>({
      data: ROWS,
      urlAdapter: adapter,
      columns,
      paginationMode: mode,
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
  render(
    <Theme>
      <Harness />
    </Theme>
  );
}

describe("Radix gaps", () => {
  it("footer previous button goes back a page", () => {
    mount({}, "limit=1&page=2");
    fireEvent.click(screen.getByRole("button", { name: "Previous page" }));
    expect(adapter.getSearch()).not.toContain("page=2");
  });

  it("paginates to a numbered page button", () => {
    mount({}, "limit=1");
    fireEvent.click(screen.getByRole("button", { name: "Go to page 2" }));
    expect(adapter.getSearch()).toContain("page=2");
  });

  it("clear-all chip link calls onClearFilters", () => {
    const onClearFilters = vi.fn();
    mount(
      { filterLabels: { status: (v) => `Status: ${v}` }, onClearFilters },
      "f_status=Active"
    );
    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(onClearFilters).toHaveBeenCalled();
  });

  it("bulk bar Clear button drops the selection", () => {
    mount({ bulkActions: [{ key: "x", label: "X", onClick: vi.fn() }] });
    fireEvent.click(screen.getByLabelText("Select all"));
    expect(screen.getByText("2 selected")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(screen.queryByText("2 selected")).toBeNull();
  });

  it("desktop: renders icon row actions and fires them", () => {
    const onClick = vi.fn();
    mount({
      rowActions: [
        {
          key: "view",
          label: "View",
          icon: <span aria-hidden>i</span>,
          onClick,
        },
      ],
    });
    fireEvent.click(screen.getAllByRole("button", { name: "View" })[0]!);
    expect(onClick).toHaveBeenCalledWith(ROWS[0]);
  });

  it("virtualizes desktop rows when enabled", () => {
    mockBodyData([{ row: { id: "b", name: "Bob" }, index: 1, key: "b" }], 40);
    mount({ virtualize: true, estimateRowSize: 40 }, "", "infinite");
    expect(screen.queryByText("Alice")).toBeNull();
    expect(screen.getByText("Bob")).toBeInTheDocument();
  });

  it("virtualizes mobile cards when enabled", () => {
    const windowed = cardsInWindow(cards(), {
      rows: [{ row: { id: "b", name: "Bob" }, index: 1, key: "b" }],
      paddingTop: 132,
      paddingBottom: 132,
    });
    mount({
      forceMobile: true,
      virtualize: true,
      estimateCardSize: 132,
      features: [windowed],
    });
    expect(screen.queryByText("Alice")).toBeNull();
    expect(screen.getByText("Bob")).toBeInTheDocument();
  });
});
