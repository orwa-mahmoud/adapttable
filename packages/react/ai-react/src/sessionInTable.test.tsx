import type {
  AssistantTransport,
  AssistantTransportReply,
} from "@adapttable/ai";
import { useFeatureState } from "@adapttable/react/adapter";
import { type ColumnDef, DataTable } from "@adapttable/unstyled";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { useTableAssistant } from "./assistant";
import { TABLE_AGENT_STATE, tableAgent } from "./react";

interface Person {
  id: string;
  name: string;
}

const ROWS: Person[] = [
  { id: "1", name: "Ada" },
  { id: "2", name: "Grace" },
];
const COLUMNS: ColumnDef<Person>[] = [{ key: "name", header: "Name" }];

/** A panel inside the table, on the session the table publishes. */
function Panel({ transport }: Readonly<{ transport: AssistantTransport }>) {
  const session = useFeatureState(TABLE_AGENT_STATE);
  const assistant = useTableAssistant({ session, transport });
  return (
    <>
      <button type="button" onClick={() => void assistant.send("Sort by name")}>
        Ask
      </button>
      <ol>
        {assistant.messages.map((message) => (
          <li key={message.id}>{message.text}</li>
        ))}
      </ol>
    </>
  );
}

it("answers a question the table was drawn again in the middle of", async () => {
  const disconnect = vi.fn();
  const asked: (AbortSignal | undefined)[] = [];
  let answer: ((reply: AssistantTransportReply) => void) | undefined;
  const transport: AssistantTransport = {
    disconnect,
    send: ({ signal }) => {
      asked.push(signal);
      return new Promise((resolve) => {
        answer = resolve;
      });
    },
  };
  const table = () => (
    <DataTable<Person>
      data={ROWS}
      columns={COLUMNS}
      rowKey={(row) => row.id}
      urlSync={false}
      features={[tableAgent({ tableId: "people" })]}
      tableFooter={<Panel transport={transport} />}
    />
  );
  const { rerender } = render(table());
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Ask" }));
    await Promise.resolve();
  });
  expect(asked).toHaveLength(1);

  rerender(table());
  expect(asked[0]?.aborted).toBe(false);
  expect(disconnect).not.toHaveBeenCalled();

  await act(async () => {
    answer?.({ text: "Sorted by name." });
    await Promise.resolve();
  });
  expect((await screen.findByText("Sorted by name.")).tagName).toBe("LI");
});
