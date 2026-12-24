/**
 * What a host sets on a row reaches the host's rows alone, in antd's own table
 * and in its phone cards.
 */
import { screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { DataTable } from "./data-table.test-utils";
import type { ColumnDef } from "./index";
import { renderAntd } from "./test-utils";

interface Row {
  id: string;
  name: string;
  team: string;
}
const ROWS: Row[] = [
  { id: "a", name: "Ada", team: "Core" },
  { id: "b", name: "Bob", team: "Web" },
];
const COLUMNS: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (row) => row.name },
  { key: "team", header: "Team", accessor: (row) => row.team },
];
const rowKey = (row: Row) => row.id;

it("asks for a class only for the rows the host gave", () => {
  const rowClassName = vi.fn((row: Row) =>
    row.id === "a" ? "is-first" : undefined
  );
  renderAntd(
    <DataTable<Row>
      data={ROWS}
      columns={COLUMNS}
      rowKey={rowKey}
      urlSync={false}
      forceMobile={false}
      groupBy="team"
      rowClassName={rowClassName}
      extraRows={[{ key: "note", kind: "fullWidth", render: () => "Note" }]}
    />
  );
  expect(screen.getByText("Note")).toBeInTheDocument();
  expect(rowClassName).toHaveBeenCalled();
  for (const [row] of rowClassName.mock.calls) expect(ROWS).toContain(row);
  expect(screen.getByText("Ada").closest("tr")).toHaveClass("is-first");
  expect(screen.getByText("Bob").closest("tr")).not.toHaveClass("is-first");
});

it("names a card's own lines, not those of a table drawn inside a field", () => {
  renderAntd(
    <DataTable<Row>
      data={ROWS.slice(0, 1)}
      columns={[
        ...COLUMNS,
        {
          key: "visits",
          header: "Visits",
          Cell: () => (
            <table>
              <tbody>
                <tr>
                  <th scope="row">City</th>
                  <td>Inner</td>
                </tr>
              </tbody>
            </table>
          ),
        },
      ]}
      rowKey={rowKey}
      urlSync={false}
      forceMobile
    />
  );
  expect(screen.getByText("Inner").closest("tr")).not.toHaveAttribute(
    "data-adapttable-part"
  );
  expect(
    screen.getByText("Visits").closest('[data-adapttable-part="card-row"]')
  ).not.toBeNull();
});

it("keeps a row's height as the least a card is tall", () => {
  renderAntd(
    <DataTable<Row>
      data={ROWS}
      columns={COLUMNS}
      rowKey={rowKey}
      urlSync={false}
      forceMobile
      rowHeight={(row) => (row.id === "a" ? 90 : 60)}
    />
  );
  const heights = [...document.querySelectorAll<HTMLElement>(".ant-card")].map(
    (card) => card.style.minHeight
  );
  expect(heights).toEqual(["90px", "60px"]);
});
