import { act, render } from "@testing-library/react";
import { type ReactNode, useState } from "react";
import { describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import { useDataTableShell } from "../useDataTableShell";
import { DataTableShellView } from "./chromeBodyGate";

const gate = vi.hoisted(() => {
  let finish: (feature: { id: string }) => void = (_feature) => undefined;
  const promise = new Promise<{ id: string }>((resolve) => {
    finish = resolve;
  });
  return {
    promise,
    finish: () =>
      finish({
        id: "virtualize",
        apply: () => ({ virtualize: true }),
      } as { id: string }),
  };
});
vi.mock("./virtualize", () => ({
  virtualize: () => gate.promise,
}));

interface Row {
  id: string;
}
const columns: ColumnDef<Row>[] = [{ key: "id", accessor: (row) => row.id }];
const rows = (count: number): Row[] =>
  Array.from({ length: count }, (_, index) => ({ id: String(index) }));

let latestWindowed = false;

function paintedIds(view: {
  tableProps: {
    rowEntries?: readonly { row: Row; key: string }[];
    rowWindowed?: boolean;
  };
}): ReactNode {
  latestWindowed = view.tableProps.rowWindowed === true;
  return (
    <ul>
      {(view.tableProps.rowEntries ?? []).map((entry) => (
        <li key={entry.key} data-row-id={entry.row.id} />
      ))}
    </ul>
  );
}

function PhoneTable({
  count,
  onShrink,
}: {
  readonly count: number;
  readonly onShrink?: (shrink: () => void) => void;
}) {
  const [shown, setShown] = useState(count);
  onShrink?.(() => setShown(10));
  const shell = useDataTableShell(
    {
      data: rows(shown),
      columns,
      rowKey: (row) => row.id,
      urlSync: false,
      forceMobile: true,
      paginationMode: "infinite",
      defaults: { limit: shown },
    },
    () => null
  );
  return <DataTableShellView shell={shell}>{paintedIds}</DataTableShellView>;
}

function ids(): string[] {
  return [...document.querySelectorAll("[data-row-id]")].map(
    (row) => row.getAttribute("data-row-id") ?? ""
  );
}

describe("a slow window module", () => {
  it("keeps the direct rows until the module resolves, and drops it if the count falls or the table unmounts", async () => {
    const first = render(<PhoneTable count={1000} />);
    expect(ids()).toHaveLength(1000);
    first.unmount();

    let shrink: () => void = () => undefined;
    render(<PhoneTable count={1000} onShrink={(next) => (shrink = next)} />);
    expect(ids()).toHaveLength(1000);
    act(() => shrink());
    gate.finish();
    await act(async () => {
      await Promise.resolve();
    });
    expect(ids()).toEqual(rows(10).map((row) => row.id));
    expect(latestWindowed).toBe(false);
  });
});
