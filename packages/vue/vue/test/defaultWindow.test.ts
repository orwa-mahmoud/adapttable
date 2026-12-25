import { describe, expect, it, vi } from "vitest";
import { effectScope, nextTick } from "vue";

import { cards } from "../src/features/cards";
import { useDataTableShell } from "../src/useDataTableShell";

const columns = [{ key: "id" }];
const rows = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ id: String(index) }));

function shell(count: number, forceMobile = false) {
  const scope = effectScope();
  const table = scope.run(() =>
    useDataTableShell({
      data: rows(count),
      columns,
      rowKey: (row: { id: string }) => row.id,
      urlSync: false,
      paginationMode: "infinite",
      defaults: { limit: count },
      features: [cards()],
      forceMobile,
    })
  );
  if (!table) throw new Error("shell missing");
  return { table, stop: () => scope.stop() };
}

describe("default window", () => {
  it("keeps a phone table direct", async () => {
    const { table, stop } = shell(5000, true);
    await nextTick();
    expect(table.features.value.map((feature) => feature.id)).not.toContain(
      "virtualize"
    );
    stop();
  });

  it("windows a desktop table at 1,000 rows", async () => {
    const { table, stop } = shell(1000);
    expect(table.features.value.map((feature) => feature.id)).not.toContain(
      "virtualize"
    );
    await vi.waitFor(() => {
      expect(table.features.value.map((feature) => feature.id)).toContain(
        "virtualize"
      );
    });
    stop();
  });
});
