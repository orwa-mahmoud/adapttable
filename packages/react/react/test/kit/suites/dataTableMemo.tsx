import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import {
  type ColumnDef,
  createMemoryAdapter,
  useFrontendData,
} from "@adapttable/react";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { expect, vi } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `DataTable.memo.test.tsx` suite: behaviour every React kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function dataTableMemoTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  const { findInTable, rowActions, rowPinning } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    /**
     * Desktop row memoization acceptance: unchanged rows must NOT re-render
     * (their accessors must not be re-invoked) when unrelated table state
     * changes — a search keystroke, a hover, or another row's selection.
     */

    interface Row {
      id: string;
      name: string;
      city: string;
    }
    const ROWS: Row[] = [
      { id: "a", name: "Alice", city: "Dubai" },
      { id: "b", name: "Bob", city: "Riyadh" },
    ];

    // The probe: every desktop row render invokes this once for the Name cell.
    const accessor = vi.fn((r: Row) => r.name);
    // Module-level so the columns identity is stable across re-renders — an
    // inline `columns` array would defeat the row memo by design.
    const columns: ColumnDef<Row>[] = [
      { key: "name", header: "Name", accessor, sortable: true },
      { key: "city", header: "City", accessor: (r) => r.city },
    ];

    /**
     * The first body row's selection checkbox. Most kits label the input;
     * Ant Design titles the cell that holds it.
     */
    const firstRowCheckbox = (): HTMLElement =>
      screen.queryAllByLabelText("Select row")[0] ??
      document.querySelector<HTMLElement>(
        'tbody [title="Select row"] input[type="checkbox"]'
      )!;

    /** Sort by the Name column: a button in most kits, the header in Ant Design. */
    const sortByName = (): void => {
      fireEvent.click(
        screen.queryByRole("button", { name: /sort by: name/i }) ??
          screen.getByRole("columnheader", { name: /name/i })
      );
    };

    function mount(
      override: Partial<Omit<Parameters<typeof DataTable<Row>>[0], "mode">> = {}
    ) {
      const adapter = createMemoryAdapter("");
      function Harness() {
        const source = useFrontendData<Row>({
          data: ROWS,
          urlAdapter: adapter,
          columns,
          paginationMode: "paged",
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
      return render(<Harness />);
    }

    describe(`<DataTable> (${kit.name}) desktop row memoization`, () => {
      it("does not re-invoke accessors for unchanged rows on a search keystroke", () => {
        mount();
        expect(accessor).toHaveBeenCalled();
        accessor.mockClear();
        // A keystroke re-renders the whole table (controlled input state), but
        // no row's visual inputs changed — the memo must skip every row. The
        // debounce hasn't elapsed, so the rows themselves are untouched.
        fireEvent.change(screen.getByLabelText("Search"), {
          target: { value: "ali" },
        });
        expect(screen.getByText("Alice")).toBeInTheDocument();
        expect(screen.getByText("Bob")).toBeInTheDocument();
        expect(accessor).not.toHaveBeenCalled();
      });

      // A drawn row asks each of its actions whether to show.
      const drawn = vi.fn((_row: Row) => false);
      const open = {
        key: "open",
        label: "Open",
        onClick: () => undefined,
        isHidden: drawn,
      };

      it("draws no row again on a search keystroke while rows can be pinned", () => {
        mount({ features: [rowActions<Row>([open]), rowPinning()] });
        expect(drawn).toHaveBeenCalled();
        drawn.mockClear();
        fireEvent.change(screen.getByLabelText("Search"), {
          target: { value: "ali" },
        });
        expect(screen.getByLabelText("Search")).toHaveValue("ali");
        expect(drawn).not.toHaveBeenCalled();
      });

      it("draws no row again on a search keystroke while find marks a match", async () => {
        mount({
          urlSync: false,
          features: [rowActions<Row>([open]), findInTable({ button: true })],
        });
        const part = (name: string) =>
          document.querySelector<HTMLElement>(
            `[data-adapttable-part="${name}"]`
          )!;
        fireEvent.click(part("find-button"));
        fireEvent.change(part("find-input"), { target: { value: "ali" } });
        await waitFor(() => {
          expect(document.querySelectorAll("[data-cell-match]")).toHaveLength(
            1
          );
        });
        drawn.mockClear();
        fireEvent.change(screen.getByLabelText("Search"), {
          target: { value: "b" },
        });
        expect(screen.getByLabelText("Search")).toHaveValue("b");
        expect(drawn).not.toHaveBeenCalled();
      });

      it("prefetch reaches the rendered rows through the shell", () => {
        const prefetch = vi.fn();
        mount({ prefetch });
        fireEvent.mouseEnter(screen.getByText("Alice").closest("tr")!);
        expect(prefetch).toHaveBeenCalledWith(
          expect.objectContaining({ name: "Alice" })
        );
      });

      it("does not re-invoke accessors when hovering a row without prefetch", () => {
        mount();
        accessor.mockClear();
        fireEvent.mouseEnter(screen.getByText("Alice").closest("tr")!);
        expect(accessor).not.toHaveBeenCalled();
      });

      it("re-renders only the toggled row on a single-row selection change", () => {
        mount({ bulkActions: [{ key: "x", label: "X", onClick: vi.fn() }] });
        accessor.mockClear();
        fireEvent.click(firstRowCheckbox());
        expect(screen.getByText("1 selected")).toBeInTheDocument();
        // Cell-level memoization is finer than the row: the checkbox cell above
        // re-renders and the count updates, while no row's data accessor re-runs —
        // not even the toggled row's. The assertions above are what prove the
        // render happened, so this cannot pass by rendering nothing.
        expect(accessor).not.toHaveBeenCalled();
      });

      it("re-renders only the toggled row when expanding a detail panel", () => {
        mount({ renderRowDetail: (row) => <div>detail-{row.name}</div> });
        accessor.mockClear();
        fireEvent.click(
          screen.getAllByRole("button", { name: "Expand row" })[0]!
        );
        expect(screen.getByText("detail-Alice")).toBeInTheDocument();
        // Same claim on the expansion path: the chevron cell re-renders and the
        // detail row arrives, and no data cell is rebuilt for it.
        expect(accessor).not.toHaveBeenCalled();
      });

      it("still updates rows when their data actually changes (memo is not stale)", () => {
        mount();
        // First click sorts ascending — already the rendered order, so the memo
        // may legitimately skip. The second click flips to descending: indexes
        // and row identities change, so the rows MUST re-render.
        sortByName();
        accessor.mockClear();
        sortByName();
        expect(accessor).toHaveBeenCalled();
        const cells = screen.getAllByRole("cell").map((c) => c.textContent);
        expect(cells.indexOf("Bob")).toBeLessThan(cells.indexOf("Alice"));
      });

      it("shows a live accessor-only cell update without re-running other rows' accessors", () => {
        const bobCityProbe = vi.fn();
        const liveColumns: ColumnDef<Row>[] = [
          { key: "name", header: "Name", accessor: (r) => r.name },
          {
            key: "city",
            header: "City",
            accessor: (r) => {
              if (r.id === "b") bobCityProbe();
              return r.city;
            },
          },
        ];
        const adapter = createMemoryAdapter("");
        function Harness() {
          const [rows, setRows] = useState(ROWS);
          const source = useFrontendData<Row>({
            data: rows,
            urlAdapter: adapter,
            columns: liveColumns,
            paginationMode: "paged",
          });
          return (
            <>
              <button
                type="button"
                onClick={() =>
                  setRows((prev) =>
                    prev.map((row) =>
                      row.id === "a" ? { ...row, name: "Alicia" } : row
                    )
                  )
                }
              >
                Update Alice
              </button>
              <DataTable
                source={source}
                columns={liveColumns}
                rowKey={(r) => r.id}
              />
            </>
          );
        }
        render(<Harness />);
        expect(screen.getByText("Alice")).toBeInTheDocument();
        bobCityProbe.mockClear();
        fireEvent.click(screen.getByRole("button", { name: "Update Alice" }));
        expect(screen.getByText("Alicia")).toBeInTheDocument();
        expect(screen.getByText("Bob")).toBeInTheDocument();
        expect(bobCityProbe).not.toHaveBeenCalled();
      });

      const rowKey = (row: Row) => row.id;
      const bulkActions = [{ key: "x", label: "X", onClick: () => undefined }];

      /** A table whose rows the host replaces when "Apply" is pressed. */
      function mountLive(
        liveColumns: ColumnDef<Row>[],
        change: (rows: Row[]) => Row[]
      ) {
        const adapter = createMemoryAdapter("");
        function Harness() {
          const [rows, setRows] = useState(ROWS);
          const source = useFrontendData<Row>({
            data: rows,
            urlAdapter: adapter,
            columns: liveColumns,
            paginationMode: "paged",
          });
          return (
            <>
              <button type="button" onClick={() => setRows(change)}>
                Apply
              </button>
              <DataTable
                source={source}
                columns={liveColumns}
                rowKey={rowKey}
                forceMobile={false}
              />
            </>
          );
        }
        render(<Harness />);
        return () =>
          fireEvent.click(screen.getByRole("button", { name: "Apply" }));
      }

      it("shows a committed edit at once and reads no other row", async () => {
        const bobProbe = vi.fn();
        const editable: ColumnDef<Row>[] = [
          {
            key: "name",
            header: "Name",
            accessor: (r) => {
              if (r.id === "b") bobProbe();
              return r.name;
            },
            editable: true,
          },
        ];
        const adapter = createMemoryAdapter("");
        function Harness() {
          const [rows, setRows] = useState(ROWS);
          const source = useFrontendData<Row>({
            data: rows,
            urlAdapter: adapter,
            columns: editable,
            paginationMode: "paged",
          });
          return (
            <DataTable
              source={source}
              columns={editable}
              rowKey={rowKey}
              forceMobile={false}
              onCellEdit={(row, _key, next) =>
                setRows((prev) =>
                  prev.map((item) =>
                    item.id === row.id ? { ...item, name: String(next) } : item
                  )
                )
              }
            />
          );
        }
        render(<Harness />);
        fireEvent.doubleClick(
          document.querySelector<HTMLElement>(
            '[data-adapttable-part="edit-cell-activate"]'
          )!
        );
        const editor = document.querySelector<HTMLElement>(
          '[data-adapttable-part="edit-cell-editor"]'
        )!;
        bobProbe.mockClear();
        fireEvent.change(editor, { target: { value: "Alicia" } });
        fireEvent.keyDown(editor, { key: "Enter" });
        await act(() => Promise.resolve());

        expect(screen.getByText("Alicia")).toBeInTheDocument();
        expect(screen.queryByText("Alice")).toBeNull();
        expect(bobProbe).not.toHaveBeenCalled();
      });

      it("reads no cell on a selection while cells are editable", () => {
        const editable: ColumnDef<Row>[] = [
          { ...columns[0]!, editable: true },
          columns[1]!,
        ];
        mount({ columns: editable, onCellEdit: vi.fn(), bulkActions });
        accessor.mockClear();
        fireEvent.click(firstRowCheckbox());
        expect(screen.getByText("1 selected")).toBeInTheDocument();
        expect(accessor).not.toHaveBeenCalled();
      });

      it("redraws a column's own cell when its row is replaced", () => {
        const apply = mountLive(
          [
            {
              key: "name",
              header: "Name",
              Cell: ({ row }) => <b>{row.name}</b>,
            },
          ],
          (rows) =>
            rows.map((row) =>
              row.id === "a" ? { ...row, name: "Alicia" } : row
            )
        );
        apply();
        expect(screen.getByText("Alicia")).toBeInTheDocument();
        expect(screen.queryByText("Alice")).toBeNull();
      });

      it("keeps a printed row number right when rows change places", () => {
        const apply = mountLive(
          [
            {
              key: "name",
              header: "Name",
              Cell: ({ row, rowIndex }) => (
                <b>{`${row.name} at ${String(rowIndex)}`}</b>
              ),
            },
          ],
          (rows) => [...rows].reverse()
        );
        expect(screen.getByText("Alice at 0")).toBeInTheDocument();
        apply();
        expect(screen.getByText("Bob at 0")).toBeInTheDocument();
        expect(screen.getByText("Alice at 1")).toBeInTheDocument();
      });

      it("follows a column replaced under the same key", () => {
        const byName: ColumnDef<Row>[] = [
          { key: "label", header: "Label", accessor: (r) => r.name },
        ];
        const byCity: ColumnDef<Row>[] = [
          { key: "label", header: "Label", accessor: (r) => r.city },
        ];
        const adapter = createMemoryAdapter("");
        function Harness() {
          const [shown, setShown] = useState(byName);
          const source = useFrontendData<Row>({
            data: ROWS,
            urlAdapter: adapter,
            columns: shown,
            paginationMode: "paged",
          });
          return (
            <>
              <button type="button" onClick={() => setShown(byCity)}>
                Show cities
              </button>
              <DataTable
                source={source}
                columns={shown}
                rowKey={rowKey}
                forceMobile={false}
              />
            </>
          );
        }
        render(<Harness />);
        expect(screen.getByText("Alice")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Show cities" }));
        expect(screen.getByText("Dubai")).toBeInTheDocument();
        expect(screen.queryByText("Alice")).toBeNull();
      });
    });

    describe(`<DataTable> (${kit.name}) cell text`, () => {
      for (const [place, forceMobile] of [
        ["a table", false],
        ["a card", true],
      ] as const) {
        it(`keeps a raw negative number's sign in front of it in ${place}`, () => {
          interface Account {
            id: string;
            balance: number;
          }
          const accounts: ColumnDef<Account>[] = [
            { key: "balance", header: "Balance", accessor: (r) => r.balance },
          ];
          render(
            <DataTable
              data={[{ id: "1", balance: -5 }]}
              columns={accounts}
              rowKey={(r: Account) => r.id}
              urlSync={false}
              forceMobile={forceMobile}
            />
          );
          // The mark holds the sign on the left in a right-to-left table.
          expect(document.body.textContent).toContain("\u200E-5");
        });
      }
    });
  });
}
