import type { ColumnDef } from "@adapttable/react";
import { rowActions } from "@adapttable/react/features";
import { expect, it, vi } from "vitest";

import { dataTableMemoTests } from "../../react/test/kit/suites/dataTableMemo";
import { kit } from "./data-table.test-utils";

for (const test of dataTableMemoTests(kit)) it(test.name, test.run);

it("draws no row again when the page around a table with its own classes does", () => {
  interface Row {
    id: string;
    name: string;
  }
  const rows: Row[] = [
    { id: "a", name: "Alice" },
    { id: "b", name: "Bob" },
  ];
  const columns: ColumnDef<Row>[] = [
    { key: "name", header: "Name", accessor: (row) => row.name },
  ];
  // A drawn row asks each of its actions whether to show.
  const drawn = vi.fn((_row: Row) => false);
  const features = [
    rowActions<Row>([
      {
        key: "open",
        label: "Open",
        onClick: () => undefined,
        isHidden: drawn,
      },
    ]),
  ];
  const rowKey = (row: Row) => row.id;
  const classNames = { root: "mine" };
  const { Table, render } = kit;
  const page = () => (
    <Table<Row>
      data={rows}
      columns={columns}
      rowKey={rowKey}
      urlSync={false}
      forceMobile={false}
      features={features}
      classNames={classNames}
    />
  );
  const { rerender } = render(page());
  expect(drawn).toHaveBeenCalled();
  drawn.mockClear();

  rerender(page());

  expect(drawn).not.toHaveBeenCalled();
});
