import type { AgentManifest, AgentSession } from "@adapttable/ai";
import { useDataTableShell } from "@adapttable/vue/adapter";
import { columnLayout } from "@adapttable/vue/features";
import { afterEach, expect, it } from "vitest";
import { effectScope, nextTick } from "vue";

import { tableAgent } from "../src/tableAgent";

const stops: (() => void)[] = [];
afterEach(() => stops.splice(0).forEach((stop) => stop()));

it("publishes the manifest when a column is hidden, moved or pinned", async () => {
  const published: AgentManifest[] = [];
  let session: AgentSession | undefined;
  const scope = effectScope();
  stops.push(() => scope.stop());
  const shell = scope.run(() =>
    useDataTableShell({
      data: [{ id: "1", name: "Ada", team: "A" }],
      columns: [{ key: "id" }, { key: "name" }, { key: "team" }],
      rowKey: (row: { id: string }) => row.id,
      urlSync: false,
      features: [
        columnLayout(),
        tableAgent({
          tableId: "layout",
          bridge: {
            attach: (next) => {
              session = next;
            },
            publish: (manifest) => {
              published.push(manifest);
            },
          },
        }),
      ],
    })
  );
  if (!shell) throw new Error("missing shell");
  const settle = async () => {
    await nextTick();
    await nextTick();
  };
  await settle();
  const layout = () => shell.table.layout.value;
  for (const change of [
    () => layout().setHidden("team", true),
    () => layout().setOrder(["team", "id", "name"]),
    () => layout().setPinned("name", "start"),
  ]) {
    const count = published.length;
    change();
    await settle();
    expect(published).toHaveLength(count + 1);
    expect(published.at(-1)?.viewRevision).toBe(
      session?.manifest().viewRevision
    );
  }
});
