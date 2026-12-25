import {
  type ColumnDef,
  createMemoryAdapter,
  useFrontendData,
} from "@adapttable/react";
import { fireEvent, render, screen } from "@testing-library/react";
import { useMemo } from "react";
import { describe, expect, it } from "vitest";

import { expectPressArea } from "../../react/test/kit/pressArea";
import { cards } from "./cards";
import { DataTable } from "./DataTable";
import { groupingPanel } from "./grouping-panel";

interface Row {
  id: string;
  team: string;
  status: string;
  qty: number;
}

const rows: Row[] = [
  { id: "1", team: "Core", status: "Open", qty: 2 },
  { id: "2", team: "Web", status: "Done", qty: 3 },
];

const columns: ColumnDef<Row>[] = [
  { key: "team", header: "Team", accessor: (row) => row.team },
  { key: "status", header: "Status", accessor: (row) => row.status },
  {
    key: "qty",
    header: "Quantity",
    accessor: (row) => row.qty,
    aggregatable: {
      default: "sum",
      operations: ["sum", "avg"],
    },
  },
];

function renderTable(initial: readonly string[] = []) {
  return render(<Harness initial={initial} />);
}

function Harness({
  initial,
  mobile = false,
}: Readonly<{
  initial: readonly string[];
  mobile?: boolean;
}>) {
  const urlAdapter = useMemo(() => createMemoryAdapter(""), []);
  const source = useFrontendData({ data: rows, columns, urlAdapter });
  return (
    <DataTable
      source={source}
      columns={columns}
      rowKey={(row) => row.id}
      forceMobile={mobile}
      features={[cards(), groupingPanel<Row>(initial, {})]}
    />
  );
}

function groupingKeys(): string[] {
  return [
    ...document.querySelectorAll(
      '[data-adapttable-part="grouping-chip-handle"]'
    ),
  ].map((element) => element.textContent?.replace("⋮⋮", "").trim() ?? "");
}

describe("unstyled GroupingPanel", () => {
  it("removes a chip from a 24 px press area", () => {
    render(<Harness initial={["team"]} mobile={false} />);
    expectPressArea(
      screen.getByRole("button", { name: "Remove Team from grouping" })
    );
  });

  it("removes a chip from a 44 px button on a phone", () => {
    render(<Harness initial={["team"]} mobile={true} />);
    expect(
      screen.getByRole("button", { name: "Remove Team from grouping" })
    ).toHaveStyle({ minWidth: "44px", minHeight: "44px" });
  });

  it("removes an aggregation from a 24 px press area", () => {
    render(<Harness initial={["team"]} mobile={false} />);
    expectPressArea(
      document.querySelector(
        '[data-adapttable-part="grouping-aggregation-remove"]'
      )
    );
  });

  it("removes an aggregation from a 44 px button on a phone", () => {
    render(<Harness initial={["team"]} mobile={true} />);
    expect(
      document.querySelector(
        '[data-adapttable-part="grouping-aggregation-remove"]'
      )
    ).toHaveStyle({ minWidth: "44px", minHeight: "44px" });
  });

  it("renders above the table with shared part names and native controls", () => {
    renderTable(["team"]);

    const panel = document.querySelector(
      '[data-adapttable-part="grouping-panel"]'
    )!;
    const table = document.querySelector('[data-adapttable-part="table"]')!;
    expect(panel).toHaveAccessibleName("Row grouping");
    expect(panel.compareDocumentPosition(table)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
    const drop = document.querySelector(
      '[data-adapttable-part="grouping-drop-zone"]'
    );
    expect(drop).not.toBeNull();
    expect(drop?.getAttribute("style") ?? "").not.toMatch(/border:\s*0/);
    expect(
      screen.getByRole("combobox", { name: "Add grouping column" }).tagName
    ).toBe("SELECT");
  });

  it("adds a grouping column from the native select", () => {
    renderTable();

    fireEvent.change(
      screen.getByRole("combobox", { name: "Add grouping column" }),
      { target: { value: "team" } }
    );

    expect(groupingKeys()).toEqual(["1. Team"]);
  });

  it("reorders grouping chips with arrow keys", () => {
    renderTable(["team", "status"]);

    fireEvent.keyDown(
      screen.getByRole("button", { name: "Move Team grouping" }),
      { key: "ArrowRight" }
    );

    expect(groupingKeys()).toEqual(["1. Status", "2. Team"]);
  });

  it("removes a grouping chip", () => {
    renderTable(["team"]);

    fireEvent.click(
      screen.getByRole("button", { name: "Remove Team from grouping" })
    );

    expect(groupingKeys()).toEqual([]);
  });

  it("selects an aggregate column and aggregation", () => {
    renderTable(["team"]);

    const aggregate = screen.getByRole("combobox", {
      name: "Quantity aggregation",
    });
    expect(aggregate).toHaveValue("sum");
    fireEvent.change(aggregate, { target: { value: "avg" } });

    expect(aggregate).toHaveValue("avg");
    fireEvent.click(
      screen.getByRole("button", { name: "Remove Quantity aggregation" })
    );
    expect(
      screen.queryByRole("combobox", { name: "Quantity aggregation" })
    ).not.toBeInTheDocument();
  });
});
