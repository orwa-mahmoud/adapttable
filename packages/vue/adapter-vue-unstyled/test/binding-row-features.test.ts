import { rowActions, rowPinning } from "@adapttable/vue/features";
import { afterEach, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";

import { DataTable } from "../src";
import { cards } from "../src/cards";

interface Row {
  readonly id: string;
  readonly name: string;
}
const data: readonly Row[] = [
  { id: "a", name: "Ada" },
  { id: "b", name: "Bob" },
];
const stops: (() => void)[] = [];
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
});

it.each([false, true])(
  "draws the row controls of features imported from the binding (cards: %s)",
  async (forceMobile) => {
    const open = vi.fn();
    const root = document.createElement("div");
    document.body.append(root);
    const app = createApp({
      render: () =>
        h(DataTable<Row>, {
          data,
          columns: [{ key: "name" }],
          rowKey: (row: Row) => row.id,
          features: [
            cards(),
            rowActions<Row>([{ key: "open", label: "Open", onClick: open }]),
            rowPinning(),
          ],
          forceMobile,
          searchable: false,
          urlSync: false,
        }),
    });
    app.mount(root);
    stops.push(() => {
      app.unmount();
      root.remove();
    });
    await nextTick();
    await nextTick();
    const buttons = [
      ...root.querySelectorAll<HTMLButtonElement>(
        '[data-row-id="a"] [data-adapttable-part="action-button"]'
      ),
    ];
    // Open, and the pin controls beside it.
    expect(buttons.length).toBeGreaterThan(1);
    buttons.find((button) => button.title === "Open")?.click();
    expect(open).toHaveBeenCalledExactlyOnceWith(data[0]);
  }
);
