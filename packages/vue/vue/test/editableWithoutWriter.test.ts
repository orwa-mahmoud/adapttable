import { EDITABLE_CELL, slotRender } from "@adapttable/core/binding";
import { afterEach, expect, it, vi } from "vitest";
import { createApp } from "vue";

import { editing } from "../src/editing";
import { extendFeature } from "../src/features/tableFeature";
import {
  type ResolvedTableOptions,
  useDataTableShell,
} from "../src/useDataTableShell";

interface Row {
  readonly id: string;
}

afterEach(() => {
  vi.restoreAllMocks();
});

/** What development says about a table with an editable column. */
function warnings(options: Partial<ResolvedTableOptions<Row>>): string[] {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const app = createApp({
    setup() {
      useDataTableShell<Row>(() => ({
        data: [{ id: "a" }],
        columns: [{ key: "id", editable: true }],
        rowKey: (row: Row) => row.id,
        urlSync: false,
        ...options,
      }));
      return () => null;
    },
  });
  app.mount(document.createElement("div"));
  app.unmount();
  return warn.mock.calls
    .map(([message]) => String(message))
    .filter((message) => message.includes("editable"));
}

it("says that editable columns have nothing to write with", () => {
  expect(warnings({})).toHaveLength(1);
});

it("says nothing once an edit handler is there", () => {
  const slots = [slotRender(EDITABLE_CELL, () => null)];
  const writer = extendFeature(
    editing<Row>(() => undefined),
    slots
  );
  expect(warnings({ features: [writer] })).toEqual([]);
});
