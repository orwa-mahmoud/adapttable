import { resetDevWarnings } from "@adapttable/core/binding";
import { afterEach, describe, expect, it, vi } from "vitest";
import { effectScope } from "vue";

import { useDataTableShell } from "../src/useDataTableShell";

const load = vi.hoisted(() =>
  vi.fn(() => Promise.reject(new Error("window failed")))
);
vi.mock("../src/specialized/virtualize", () => ({
  virtualize: () => load(),
}));

const columns = [{ key: "id" }];
const rows = Array.from({ length: 1000 }, (_, index) => ({
  id: String(index),
}));

describe("failed window load", () => {
  afterEach(() => {
    resetDevWarnings();
    vi.restoreAllMocks();
  });

  it("keeps the direct rows, reports the stack once, and does not retry", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const first = effectScope();
    const table = first.run(() =>
      useDataTableShell({
        data: rows,
        columns,
        rowKey: (row: { id: string }) => row.id,
        urlSync: false,
        paginationMode: "infinite",
        defaults: { limit: rows.length },
      })
    );
    if (!table) throw new Error("shell missing");
    await vi.waitFor(() => {
      expect(load).toHaveBeenCalledOnce();
    });
    expect(table.features.value.map((feature) => feature.id)).not.toContain(
      "virtualize"
    );
    const windowWarnings = warn.mock.calls
      .map((call) => call.map(String).join(" "))
      .filter((message) => message.includes("window failed"));
    expect(windowWarnings).toHaveLength(1);
    expect(windowWarnings[0]).toContain("Error: window failed");

    const second = effectScope();
    second.run(() =>
      useDataTableShell({
        data: rows,
        columns,
        rowKey: (row: { id: string }) => row.id,
        urlSync: false,
        paginationMode: "infinite",
        defaults: { limit: rows.length },
      })
    );
    await Promise.resolve();
    expect(load).toHaveBeenCalledOnce();
    expect(
      warn.mock.calls
        .map((call) => call.map(String).join(" "))
        .filter((message) => message.includes("window failed"))
    ).toHaveLength(1);
    second.stop();
    first.stop();
  });
});
