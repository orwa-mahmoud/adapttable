import { describe, expect, it, vi } from "vitest";
import { effectScope } from "vue";

import { useServerData } from "../src/source/useServerData";
import { useDataTableShell } from "../src/useDataTableShell";

const load = vi.hoisted(() =>
  vi.fn(() => Promise.resolve({ virtualize: () => ({ id: "virtualize" }) }))
);
vi.mock("../src/specialized/virtualize", () => ({
  virtualize: () => load(),
}));

const columns = [{ key: "id" }];
const rows = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ id: String(index) }));

describe("default window row count", () => {
  it("uses rendered rows when the server total is larger and grouping is off", async () => {
    const scope = effectScope();
    scope.run(() => {
      const source = useServerData({
        rows: rows(10),
        total: 10000,
        urlSync: false,
      });
      useDataTableShell({
        source,
        columns,
        rowKey: (row: { id: string }) => row.id,
        urlSync: false,
        paginationMode: "infinite",
      });
    });
    await Promise.resolve();
    expect(load).not.toHaveBeenCalled();
    scope.stop();
  });
});
