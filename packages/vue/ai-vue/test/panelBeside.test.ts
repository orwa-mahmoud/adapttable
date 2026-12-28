import type { AgentSession, AssistantTransport } from "@adapttable/ai";
import { type ColumnDef, DataTable } from "@adapttable/vue-unstyled";
import { TableAssistant } from "@adapttable/vue-unstyled/assistant";
import { editing } from "@adapttable/vue-unstyled/editing";
import { afterEach, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, shallowRef } from "vue";

import { tableAgent, useTableAssistant } from "../src";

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
    return { text: receipt.ok ? "Renamed." : "Not renamed.", results: [] };
  },
};

const cleanup: (() => void)[] = [];
afterEach(() => {
  for (const stop of cleanup.splice(0)) stop();
});

/** The panel stands beside the table and is given the session alone. */
function mount(onEdit: (value: unknown) => void): void {
  const Orders = defineComponent(() => {
    const session = shallowRef<AgentSession>();
    const features = [
      editing<Order>((_row, _key, value) => {
        onEdit(value);
      }),
      tableAgent({
        tableId: "orders",
        commit: "immediate",
        columns: { name: { writable: true } },
        bridge: {
          attach: (value) => {
            session.value = value;
          },
        },
      }),
    ];
    const assistant = useTableAssistant(() => ({
      session: session.value,
      transport,
    }));
    return () => [
      h(DataTable<Order>, {
        data: ORDERS,
        columns: COLUMNS,
        rowKey: (order: Order) => order.id,
        features,
      }),
      session.value
        ? h(
            "button",
            { onClick: () => void assistant.send("Rename it") },
            "Ask"
          )
        : null,
      h(TableAssistant, {
        assistant: assistant.view.value,
        open: true,
        onOpenChange: assistant.setOpen,
      }),
    ];
  });
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp(Orders);
  app.mount(root);
  cleanup.push(() => {
    app.unmount();
    root.remove();
  });
}

const named = (name: RegExp) =>
  [...document.querySelectorAll<HTMLElement>("button")].find((button) =>
    name.test(button.textContent.trim())
  );

it.each([
  ["applies a write the reader approves", /^approve/i, ["Beta"]],
  ["leaves the data alone when the reader rejects it", /^reject/i, []],
])("asks in the panel beside the table, and %s", async (_, answer, edits) => {
  const onEdit = vi.fn();
  mount(onEdit);
  await vi.waitFor(() => expect(named(/^ask$/i)).toBeDefined());
  named(/^ask$/i)?.click();
  const button = await vi.waitFor(() => {
    const found = named(answer);
    if (!found) throw new Error("The panel does not ask");
    return found;
  });
  expect(onEdit).not.toHaveBeenCalled();
  button.click();
  await vi.waitFor(() => expect(named(answer)).toBeUndefined());
  await vi.waitFor(() => expect(document.body.textContent).toMatch(/enamed\./));
  expect(onEdit.mock.calls.map(([value]) => value as unknown)).toEqual(edits);
});
