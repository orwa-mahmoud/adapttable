/** Gap-fill: MUI select onChange handlers and chip delete. */
import { createMemoryAdapter, useFrontendData } from "@adapttable/react";
import type * as AdapterModule from "@adapttable/react/adapter";
import {
  TableComposition,
  type VirtualTableRow,
} from "@adapttable/react/adapter";
import { createTheme, ThemeProvider } from "@mui/material";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { cardsInWindow } from "../../react/test/kit/cardsInWindow";
import { cards } from "./cards";
import { DataTable } from "./data-table.test-utils";
import { filters as filtersFeature } from "./filters";
import type { ColumnDef } from "./index";
import { virtualize } from "./virtualize";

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
const theme = createTheme();

vi.mock("@adapttable/react/adapter", async (importOriginal) => {
  const actual = await importOriginal<typeof AdapterModule>();
  return { ...actual, TableComposition: vi.fn(actual.TableComposition) };
});

const actualAdapter = await vi.importActual<typeof AdapterModule>(
  "@adapttable/react/adapter"
);

/**
 * Force a controlled virtual window by overriding the `tableProps` the kit's
 * body receives — the body renderers read `rowEntries` exactly as from a real
 * virtualizer.
 */
function mockBodyData(
  rows: VirtualTableRow<Row>[],
  top: number,
  bottom: number
) {
  vi.mocked(TableComposition).mockImplementation(({ props, kit }) =>
    actualAdapter.TableComposition({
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
                paddingTop: top,
                paddingBottom: bottom,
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

let adapter: ReturnType<typeof createMemoryAdapter>;

beforeEach(() => {
  // Default: the real composition, so non-virtual tests run untouched.
  vi.mocked(TableComposition).mockImplementation(
    actualAdapter.TableComposition
  );
});

function mount(
  override: Partial<Omit<Parameters<typeof DataTable<Row>>[0], "mode">> = {},
  mode: "paged" | "infinite" = "paged",
  url = ""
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
    <ThemeProvider theme={theme}>
      <Harness />
    </ThemeProvider>
  );
}

describe("MUI gaps", () => {
  it("sort-by select commits a sort", () => {
    mount({ sortByOptions: [{ value: "name", label: "Name" }] });
    fireEvent.mouseDown(screen.getByLabelText("Sort by"));
    const listbox = screen.getByRole("listbox");
    fireEvent.click(within(listbox).getByText("Name"));
    expect(adapter.getSearch()).toContain("sort=name%3A");
  });

  it("rows-per-page select commits a new limit (paged mode)", () => {
    mount({}, "paged");
    fireEvent.mouseDown(screen.getByLabelText("Rows per page"));
    const listbox = screen.getByRole("listbox");
    fireEvent.click(within(listbox).getByText("50"));
    expect(adapter.getSearch()).toContain("limit=50");
  });

  it("deleting a chip clears its filter", () => {
    mount(
      {
        filterLabels: { status: (v) => `Status: ${v}` },
        features: [filtersFeature<Row>([])],
      },
      "paged",
      "f_status=Active"
    );
    const remove = screen.getByLabelText("Remove filter: Status: Active");
    fireEvent.click(remove);
    expect(adapter.getSearch()).not.toContain("f_status");
  });

  it("clear-all link clears filters", () => {
    const onClearFilters = vi.fn();
    mount(
      {
        filterLabels: { status: (v) => `Status: ${v}` },
        onClearFilters,
        features: [filtersFeature<Row>([])],
      },
      "paged",
      "f_status=Active"
    );
    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(onClearFilters).toHaveBeenCalled();
  });

  it("fires prefetch on desktop row hover", () => {
    const prefetch = vi.fn();
    mount({ prefetch });
    const cell = screen.getByText("Alice").closest("tr")!;
    fireEvent.mouseEnter(cell);
    expect(prefetch).toHaveBeenCalledWith(ROWS[0]);
  });

  it("maps destructive row action colors to MUI error buttons", () => {
    const onClick = vi.fn();
    mount({
      rowActions: [
        {
          key: "delete",
          label: "Delete",
          color: "danger",
          onClick,
        },
      ],
    });
    const button = screen.getAllByRole("button", { name: "Delete" })[0]!;
    expect(button.className).toContain("MuiButton-colorError");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledWith(ROWS[0]);
  });

  it("renders a custom Cell and a center-aligned column", () => {
    const cellCols: ColumnDef<Row>[] = [
      {
        key: "name",
        header: "Name",
        align: "center",
        Cell: ({ row }) => <b data-testid="cell">{row.name.toUpperCase()}</b>,
      },
    ];
    mount({ columns: cellCols });
    expect(screen.getAllByTestId("cell")[0]).toHaveTextContent("ALICE");
  });

  it("virtualizes desktop rows when enabled", () => {
    mockBodyData(
      [{ row: { id: "b", name: "Bob" }, index: 1, key: "b" }],
      40,
      40
    );
    mount(
      {
        virtualize: true,
        estimateRowSize: 40,
        features: [virtualize({ estimateRowSize: 40 })],
      },
      "infinite"
    );
    expect(screen.queryByText("Alice")).toBeNull();
    expect(screen.getByText("Bob")).toBeInTheDocument();
  });

  it("virtualizes mobile cards when enabled", () => {
    const windowed = cardsInWindow(cards(), {
      rows: [{ row: { id: "b", name: "Bob" }, index: 1, key: "b" }],
      paddingTop: 132,
      paddingBottom: 0,
    });
    mount({
      forceMobile: true,
      virtualize: true,
      estimateCardSize: 132,
      features: [windowed, virtualize({ estimateCardSize: 132 })],
    });
    expect(screen.queryByText("Alice")).toBeNull();
    expect(screen.getByText("Bob")).toBeInTheDocument();
  });
});
