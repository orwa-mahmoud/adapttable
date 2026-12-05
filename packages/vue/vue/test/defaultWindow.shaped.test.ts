import type { FeatureListEntry } from "@adapttable/core/binding";
import { describe, expect, it, vi } from "vitest";
import { effectScope, nextTick, type ShallowRef, shallowRef } from "vue";

import { grouping } from "../src/features/grouping";
import { type ComposedFeature } from "../src/features/tableFeature";
import { tree } from "../src/features/tree";
import { useDataTableShell } from "../src/useDataTableShell";

interface Row {
  id: string;
  team: string;
}
type Listed = readonly FeatureListEntry<ComposedFeature<Row>>[];

const gate = vi.hoisted(() => {
  let finish: (feature: { id: string }) => void = (_feature) => undefined;
  const promise = new Promise<{ id: string }>((resolve) => {
    finish = resolve;
  });
  return {
    promise,
    finish: () => finish({ id: "virtualize" }),
  };
});
const calls = vi.hoisted(() => vi.fn());
vi.mock("../src/specialized/virtualize", () => ({
  virtualize: () => {
    calls();
    return gate.promise;
  },
}));

const data = Array.from({ length: 1000 }, (_, index) => ({
  id: String(index),
  team: "A",
}));
const columns = [{ key: "id" }, { key: "team" }];
const groupedFeatures = [grouping("team")];
const treeFeatures = [tree<Row>({ getParentId: () => undefined })];

function shell(features: ShallowRef<Listed>) {
  const scope = effectScope();
  const table = scope.run(() =>
    useDataTableShell({
      data,
      columns,
      rowKey: (row: Row) => row.id,
      urlSync: false,
      paginationMode: "infinite",
      defaults: { limit: 1000 },
      features,
    })
  );
  if (!table) throw new Error("shell missing");
  return { table, stop: () => scope.stop() };
}

describe("a shaped table while the window module is pending", () => {
  it("does not window when grouping or a tree turns on before the module resolves", async () => {
    const grouped = shallowRef<Listed>([]);
    const nested = shallowRef<Listed>([]);
    const groupedTable = shell(grouped);
    const treeTable = shell(nested);
    await vi.waitFor(() => {
      expect(calls).toHaveBeenCalled();
    });
    grouped.value = groupedFeatures;
    nested.value = treeFeatures;
    await nextTick();
    gate.finish();
    await nextTick();
    expect(
      groupedTable.table.features.value.map((feature) => feature.id)
    ).not.toContain("virtualize");
    expect(
      treeTable.table.features.value.map((feature) => feature.id)
    ).not.toContain("virtualize");
    groupedTable.stop();
    treeTable.stop();
  });
});
