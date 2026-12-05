import type { FeatureListEntry } from "@adapttable/core/binding";
import { describe, expect, it, vi } from "vitest";
import { effectScope, nextTick } from "vue";

import type { ComposedFeature } from "../src/features/tableFeature";
import { useDataTableShell } from "../src/useDataTableShell";
import { views } from "../src/views/views";

interface Row {
  readonly id: string;
}

const calls = vi.hoisted(() => vi.fn());
vi.mock("../src/specialized/virtualize", () => ({
  virtualize: () => {
    calls();
    return { id: "virtualize" };
  },
}));

const columns = [{ key: "id" }];
const rows = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ id: String(index) }));

function shell(
  feature: FeatureListEntry<ComposedFeature<Row>>,
  count = 1000
) {
  const scope = effectScope();
  const table = scope.run(() =>
    useDataTableShell({
      data: rows(count),
      columns,
      rowKey: (row: Row) => row.id,
      urlSync: false,
      paginationMode: "infinite",
      defaults: { limit: count },
      forceMobile: false,
      features: [feature],
    })
  );
  if (!table) throw new Error("shell missing");
  return { table, stop: () => scope.stop() };
}

function ids(table: ReturnType<typeof shell>["table"]): string[] {
  return table.features.value.map((feature) => feature.id);
}

describe("default window layout", () => {
  it("stays direct when a desktop table paints cards", async () => {
    const { table, stop } = shell(views<Row>({ defaultMode: "cards" }));
    await nextTick();
    expect(ids(table)).toContain("views");
    expect(ids(table)).not.toContain("virtualize");
    expect(calls).not.toHaveBeenCalled();
    stop();
  });

  it("stays direct when a host view replaces the body", async () => {
    const { table, stop } = shell(
      views<Row>({
        modes: [{ key: "board", label: "Board", render: () => null }],
        defaultMode: "board",
      })
    );
    await nextTick();
    expect(ids(table)).toContain("views");
    expect(ids(table)).not.toContain("virtualize");
    expect(calls).not.toHaveBeenCalled();
    stop();
  });

  it("windows a desktop table view at 1,000 rows", async () => {
    const { table, stop } = shell(views<Row>());
    await vi.waitFor(() => {
      expect(ids(table)).toContain("virtualize");
    });
    stop();
  });
});
