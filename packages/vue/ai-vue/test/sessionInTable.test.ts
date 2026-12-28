import type {
  AssistantTransport,
  AssistantTransportReply,
} from "@adapttable/ai";
import { useFeatureState } from "@adapttable/vue/adapter";
import { type ColumnDef, DataTable } from "@adapttable/vue-unstyled";
import { columnMenu } from "@adapttable/vue-unstyled/column-menu";
import { expect, it, vi } from "vitest";
import { createApp, defineComponent, h, shallowRef } from "vue";

import { TABLE_AGENT_STATE, tableAgent, useTableAssistant } from "../src";

interface Person {
  id: string;
  name: string;
}
const ROWS: Person[] = [{ id: "1", name: "Ada" }];
const COLUMNS: ColumnDef<Person>[] = [{ key: "name", header: "Name" }];

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

/** A table with a panel inside it, on the session the table publishes. */
async function mount(transport: AssistantTransport) {
  let assistant: ReturnType<typeof useTableAssistant> | undefined;
  const Panel = defineComponent(() => {
    const session = useFeatureState(TABLE_AGENT_STATE);
    const own = useTableAssistant(() => ({
      session: session.value,
      transport,
      suggestions: [
        {
          id: "hide",
          title: "Hide",
          prompt: "Hide the name",
          requires: ["view.hideColumn"],
        },
      ],
    }));
    assistant = own;
    return () => own.messages.value.map((item) => h("p", item.text));
  });
  const withMenu = shallowRef(false);
  const label = shallowRef("People");
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp({
    render: () =>
      h(
        DataTable<Person>,
        {
          data: ROWS,
          columns: COLUMNS,
          rowKey: (row) => row.id,
          tableLabel: label.value,
          // Declared anew on each draw, as in a template.
          features: [
            tableAgent({ tableId: "people" }),
            ...(withMenu.value ? [columnMenu()] : []),
          ],
        },
        { tableFooter: () => h(Panel) }
      ),
  });
  app.mount(root);
  await settle();
  if (!assistant) throw new Error("The table drew no panel");
  return {
    assistant,
    label,
    root,
    withMenu,
    unmount() {
      app.unmount();
      root.remove();
    },
  };
}

it("answers a question the table was drawn again in the middle of", async () => {
  const disconnect = vi.fn();
  const asked: (AbortSignal | undefined)[] = [];
  let answer: ((reply: AssistantTransportReply) => void) | undefined;
  const { assistant, label, root, unmount } = await mount({
    disconnect,
    send: ({ signal }) => {
      asked.push(signal);
      return new Promise((resolve) => {
        answer = resolve;
      });
    },
  });
  disconnect.mockClear();
  void assistant.send("Sort by name");
  await settle();
  expect(asked).toHaveLength(1);

  label.value = "Everyone";
  await settle();
  expect(asked[0]?.aborted).toBe(false);
  expect(disconnect).not.toHaveBeenCalled();

  answer?.({ text: "Sorted by name." });
  await settle();
  expect(root.textContent).toContain("Sorted by name.");
  unmount();
});

it("offers a suggestion while the table can carry it out", async () => {
  const { assistant, unmount, withMenu } = await mount({
    send: () => Promise.resolve({ text: "ok" }),
  });
  const offered = () => assistant.suggestions.value.map(({ id }) => id);
  expect(offered()).toEqual([]);
  withMenu.value = true;
  await settle();
  expect(offered()).toEqual(["hide"]);
  withMenu.value = false;
  await settle();
  expect(offered()).toEqual([]);
  unmount();
});
