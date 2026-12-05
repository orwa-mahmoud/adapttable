import { resetDevWarnings } from "@adapttable/core/binding";
import { act, render } from "@testing-library/react";
import { type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import { useDataTableShell } from "../useDataTableShell";
import { DataTableShellView } from "./chromeBodyGate";

const load = vi.hoisted(() =>
  vi.fn(() => Promise.reject(new Error("window failed")))
);
vi.mock("./virtualize", () => ({
  virtualize: () => load(),
}));

interface Row {
  id: string;
}
const columns: ColumnDef<Row>[] = [{ key: "id", accessor: (row) => row.id }];
const data = Array.from({ length: 1000 }, (_, index) => ({
  id: String(index),
}));

function paintedIds(view: {
  tableProps: {
    rowEntries?: readonly { row: Row; key: string }[];
  };
}): ReactNode {
  return (
    <ul>
      {(view.tableProps.rowEntries ?? []).map((entry) => (
        <li key={entry.key} data-row-id={entry.row.id} />
      ))}
    </ul>
  );
}

function PhoneTable() {
  const shell = useDataTableShell(
    {
      data,
      columns,
      rowKey: (row: Row) => row.id,
      urlSync: false,
      forceMobile: true,
      paginationMode: "infinite",
      defaults: { limit: data.length },
    },
    () => null
  );
  return <DataTableShellView shell={shell}>{paintedIds}</DataTableShellView>;
}

describe("a failed window module", () => {
  afterEach(() => {
    resetDevWarnings();
  });

  it("keeps every direct row, reports the stack once, and does not retry", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const first = render(<PhoneTable />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(document.querySelectorAll("[data-row-id]")).toHaveLength(1000);
    expect(load).toHaveBeenCalledOnce();
    expect(warn).toHaveBeenCalledOnce();
    expect(String(warn.mock.calls[0]?.[0])).toContain("window failed");
    expect(String(warn.mock.calls[0]?.[0])).toContain("Error: window failed");
    first.unmount();

    render(<PhoneTable />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(document.querySelectorAll("[data-row-id]")).toHaveLength(1000);
    expect(load).toHaveBeenCalledOnce();
    expect(warn).toHaveBeenCalledOnce();
  });
});
