import { describe, expect, it, vi } from "vitest";
import { effectScope, type MaybeRef, shallowRef } from "vue";

import { useDataTableShell } from "../src/useDataTableShell";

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

const columns = [{ key: "id" }];
const rows = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ id: String(index) }));

function shell(data: MaybeRef<readonly { id: string }[]>) {
  const scope = effectScope();
  const table = scope.run(() =>
    useDataTableShell({
      data,
      columns,
      rowKey: (row: { id: string }) => row.id,
      urlSync: false,
      paginationMode: "infinite",
      defaults: { limit: 1000 },
    })
  );
  if (!table) throw new Error("shell missing");
  return { table, stop: () => scope.stop() };
}

describe("pending window load", () => {
  it("drops the result when the scope stops or the painted count falls", async () => {
    const stopped = shell(rows(1000));
    expect(
      stopped.table.features.value.map((feature) => feature.id)
    ).not.toContain("virtualize");
    await vi.waitFor(() => {
      expect(calls).toHaveBeenCalled();
    });
    stopped.stop();

    const data = shallowRef(rows(1000));
    const live = shell(data);
    data.value = rows(10);
    gate.finish();
    await Promise.resolve();
    expect(
      live.table.features.value.map((feature) => feature.id)
    ).not.toContain("virtualize");
    live.stop();
  });
});
