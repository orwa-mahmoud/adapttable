import {
  type ColumnDef,
  createMemoryAdapter,
  useFrontendData,
} from "@adapttable/react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { dataTableMemoTests } from "../../react/test/kit/suites/dataTableMemo";
import { kit } from "./data-table.test-utils";

for (const test of dataTableMemoTests(kit)) it(test.name, test.run);

// antd draws every row whenever its table renders, and asks for the row's
// class each time, so the class callback counts the rows drawn.
describe("rows antd draws", () => {
  interface Row {
    id: string;
    name: string;
  }
  const { DataTable } = kit;
  const {
    batchEditing,
    cellNavigation,
    columnMenu,
    editHistory,
    editing,
    grouping,
    pinnedSummaryRows,
    rowPinning,
  } = kit.features;
  const ROWS: Row[] = ["Alice", "Bob", "Carla"].map((name) => ({
    id: name,
    name,
  }));
  const columns: ColumnDef<Row>[] = [
    { key: "name", header: "Name", accessor: (row) => row.name },
  ];
  const rowKey = (row: Row) => row.id;
  const bulkActions = [{ key: "x", label: "X", onClick: () => undefined }];
  const drawn = vi.fn((_row: Row): undefined => undefined);

  function mount(
    extra: Partial<Omit<Parameters<typeof DataTable<Row>>[0], "mode">> = {
      bulkActions,
    }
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
          rowKey={rowKey}
          rowClassName={drawn}
          forceMobile={false}
          {...extra}
        />
      );
    }
    render(<Harness />);
    expect(drawn).toHaveBeenCalled();
    drawn.mockClear();
  }

  const checkboxOf = (name: string) =>
    screen
      .getByText(name)
      .closest("tr")!
      .querySelector<HTMLInputElement>('input[type="checkbox"]')!;

  it("draws none for a letter typed in the search box", () => {
    mount();
    const search = screen.getByLabelText("Search");
    fireEvent.change(search, { target: { value: "a" } });
    expect(search).toHaveValue("a");
    expect(drawn).not.toHaveBeenCalled();
  });

  const typeInSearch = () => {
    const search = screen.getByLabelText("Search");
    fireEvent.change(search, { target: { value: "a" } });
    expect(search).toHaveValue("a");
  };

  const write = () => undefined;
  const composed: [
    over: string,
    features: Parameters<typeof DataTable<Row>>[0]["features"],
  ][] = [
    ["groups and a column menu", [grouping("name"), columnMenu()]],
    ["pinned rows", [rowPinning()]],
    [
      "a pinned total",
      [pinnedSummaryRows<Row>({ bottom: [{ id: "all", name: "All" }] })],
    ],
    ["editable cells with undo", [editing<Row>(write), editHistory()]],
    [
      "a batch of edits and a column menu",
      [batchEditing<Row>(write), columnMenu()],
    ],
  ];
  it.each(composed)("draws none for a letter typed over %s", (_, features) => {
    mount({ features });
    typeInSearch();
    expect(drawn).not.toHaveBeenCalled();
  });

  it("draws none for a letter typed beside a range that can be filled", () => {
    mount({ features: [cellNavigation({ onFill: write })] });
    const cell = (address: string) =>
      document.querySelector<HTMLElement>(`[data-grid-cell="${address}"]`)!;
    fireEvent.mouseDown(cell("0:0"));
    fireEvent.mouseDown(cell("1:0"), { shiftKey: true });
    fireEvent.mouseUp(cell("1:0"));
    expect(document.querySelectorAll("[data-cell-selected]")).toHaveLength(2);
    drawn.mockClear();
    typeInSearch();
    expect(drawn).not.toHaveBeenCalled();
  });

  it("draws each once for a selected and a cleared row", () => {
    mount();
    for (const checked of [true, false]) {
      fireEvent.click(checkboxOf("Bob"));
      expect(checkboxOf("Bob").checked).toBe(checked);
      expect(checkboxOf("Alice").checked).toBe(false);
      expect(drawn).toHaveBeenCalledTimes(ROWS.length);
      drawn.mockClear();
    }
  });

  it("keeps the rows selected before when another is picked", () => {
    mount();
    fireEvent.click(checkboxOf("Alice"));
    fireEvent.click(checkboxOf("Carla"));
    fireEvent.click(checkboxOf("Alice"));
    expect(
      ROWS.filter((row) => checkboxOf(row.name).checked).map((row) => row.name)
    ).toEqual(["Carla"]);
    expect(screen.getByText("1 selected")).toBeInTheDocument();
  });
});
