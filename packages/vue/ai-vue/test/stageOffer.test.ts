/** What the agent offers a table that has no way to stage an edit. */
import type { AgentSession } from "@adapttable/ai";
import { DataTable } from "@adapttable/vue-unstyled";
import { editing } from "@adapttable/vue-unstyled/editing";
import { expect, it, vi } from "vitest";
import { type Component, createApp, h } from "vue";

import { tableAgent } from "../src";

it.each([
  [undefined, false],
  ["immediate", true],
] as const)(
  "with commit %s, offers a cell edit: %s",
  async (commit, offered) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    let session: AgentSession | undefined;
    const features = [
      editing(() => undefined),
      tableAgent({
        tableId: `offer-${String(commit)}`,
        columns: { name: { writable: true } },
        commit,
        bridge: {
          attach: (live) => {
            session = live;
          },
        },
      }),
    ];
    const app = createApp({
      render: () =>
        h(DataTable as Component, {
          data: [{ id: "1", name: "a" }],
          columns: [{ key: "name", editable: true }],
          rowKey: (row: { id: string }) => row.id,
          features,
        }),
    });
    app.mount(document.createElement("div"));
    await vi.waitFor(() => {
      expect(session).toBeDefined();
    });
    expect(session!.manifest().capabilities.includes("edit.cells")).toBe(
      offered
    );
    app.unmount();
    warn.mockRestore();
  }
);
