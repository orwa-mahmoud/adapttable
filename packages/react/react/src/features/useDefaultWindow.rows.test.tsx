import { act, render, renderHook } from "@testing-library/react";
import { type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import { useServerData } from "../source/useServerData";
import { useDataTableShell } from "../useDataTableShell";
import { DataTableShellView } from "./chromeBodyGate";
import { useDefaultWindow } from "./useDefaultWindow";

const load = vi.hoisted(() => vi.fn());
vi.mock("./virtualize", () => ({
  virtualize: () => load(),
}));

interface Row {
  id: string;
}
const columns: ColumnDef<Row>[] = [{ key: "id", accessor: (row) => row.id }];
const rows = (count: number): Row[] =>
  Array.from({ length: count }, (_, index) => ({ id: String(index) }));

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

function ServerTable() {
  const source = useServerData<Row>({
    rows: rows(10),
    total: 10000,
    onQueryChange: () => undefined,
    urlSync: false,
  });
  const shell = useDataTableShell(
    {
      source,
      columns,
      rowKey: (row) => row.id,
      urlSync: false,
      forceMobile: true,
      paginationMode: "infinite",
    },
    () => null
  );
  return <DataTableShellView shell={shell}>{paintedIds}</DataTableShellView>;
}

describe("default window row count", () => {
  it("renders the server page and does not load the window when the total is larger", async () => {
    render(<ServerTable />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(
      [...document.querySelectorAll("[data-row-id]")].map((row) =>
        row.getAttribute("data-row-id")
      )
    ).toEqual(rows(10).map((row) => row.id));
    expect(load).not.toHaveBeenCalled();
  });

  it("does not load for a paged table, a short painted list, or forceMobile false", async () => {
    const base = {
      columns,
      data: rows(5000),
      rowKey: (row: Row) => row.id,
      paginationMode: "infinite" as const,
      forceMobile: true,
    };
    renderHook(() =>
      useDefaultWindow({ ...base, paginationMode: "paged" }, 5000)
    );
    renderHook(() => useDefaultWindow(base, 10));
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: true,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }));
    renderHook(() => useDefaultWindow({ ...base, forceMobile: false }, 1000));
    await act(async () => {
      await Promise.resolve();
    });
    expect(load).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
