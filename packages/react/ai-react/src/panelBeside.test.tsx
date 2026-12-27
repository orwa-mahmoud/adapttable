import type { AgentSession, AssistantTransport } from "@adapttable/ai";
import { type ColumnDef, DataTable } from "@adapttable/unstyled";
import { TableAssistant } from "@adapttable/unstyled/assistant";
import { editing } from "@adapttable/unstyled/editing";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { expect, it, vi } from "vitest";

import { useTableAssistant } from "./assistant";
import { tableAgent } from "./react";

interface Order {
  id: string;
  name: string;
}

const COLUMNS: ColumnDef<Order>[] = [
  { key: "name", header: "Name", editable: true },
];

const ORDERS: Order[] = [{ id: "1", name: "Alpha" }];

/** The assistant renames the first order. */
const transport: AssistantTransport = {
  send: async ({ session }) => {
    const receipt = await session.execute(
      "edit.cells",
      { edits: [{ rowKey: "1", column: "name", value: "Beta" }] },
      session.manifest().viewRevision,
      "rename"
    );
    return {
      text: receipt.ok ? "Renamed." : "Not renamed.",
      results: [],
    };
  },
};

/** The panel stands beside the table and is given the session alone. */
function Orders({ onEdit }: Readonly<{ onEdit: (value: unknown) => void }>) {
  const [session, setSession] = useState<AgentSession | null>(null);
  const assistant = useTableAssistant({
    session: session ?? undefined,
    transport,
  });
  return (
    <>
      <DataTable<Order>
        data={ORDERS}
        columns={COLUMNS}
        rowKey={(order) => order.id}
        features={[
          editing<Order>((_row, _key, value) => {
            onEdit(value);
          }),
          tableAgent({
            tableId: "orders",
            commit: "immediate",
            columns: { name: { writable: true } },
            bridge: { attach: setSession },
          }),
        ]}
      />
      <button type="button" onClick={() => void assistant.send("Rename it")}>
        Ask
      </button>
      <TableAssistant
        assistant={assistant}
        open
        onOpenChange={assistant.setOpen}
      />
    </>
  );
}

it.each([
  ["applies a write the reader approves", /^approve/i, ["Beta"]],
  ["leaves the data alone when the reader rejects it", /^reject/i, []],
])("asks in the panel beside the table, and %s", async (_, answer, edits) => {
  const onEdit = vi.fn();
  render(<Orders onEdit={onEdit} />);
  fireEvent.click(screen.getByRole("button", { name: "Ask" }));
  const button = await screen.findByRole("button", { name: answer });
  expect(onEdit).not.toHaveBeenCalled();
  fireEvent.click(button);
  await waitFor(() => {
    expect(screen.queryByRole("button", { name: answer })).toBeNull();
  });
  expect(onEdit.mock.calls.map(([value]) => value as unknown)).toEqual(edits);
});
