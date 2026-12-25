/** Which features draw a column of row checkboxes. */
import type { BulkAction, StaticTableFeature } from "@adapttable/vue";
import { feature } from "@adapttable/vue/features";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";

import { bulkActions } from "../src/bulk-actions";
import { cards } from "../src/cards";
import { columnSelectionCheckbox } from "../src/column-selection";
import { DataTable } from "../src/index";
import { selection } from "../src/selection";
import { selectionStats } from "../src/selection-stats";

interface Row {
  readonly id: string;
}

const data: readonly Row[] = [{ id: "a" }, { id: "b" }];
const archive: BulkAction = {
  key: "archive",
  label: "Archive",
  onClick: vi.fn(),
};
const cleanup: (() => void)[] = [];
let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup.splice(0).forEach((run) => run());
  vi.restoreAllMocks();
});

async function mount(features: readonly StaticTableFeature[], mobile = false) {
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp({
    render: () =>
      h(DataTable<Row>, {
        data,
        columns: [{ key: "id", header: "Id" }],
        rowKey: (row: Row) => row.id,
        urlSync: false,
        forceMobile: mobile,
        features,
      }),
  });
  app.mount(root);
  cleanup.push(() => {
    app.unmount();
    root.remove();
  });
  await nextTick();
  const parts = (part: string) => [
    ...root.querySelectorAll<HTMLElement>(`[data-adapttable-part="${part}"]`),
  ];
  return {
    parts,
    said: warn.mock.calls.map((call: unknown[]) => call.join(" ")).join("\n"),
  };
}

it.each([
  ["selection()", () => selection()],
  ["bulkActions()", () => bulkActions([archive])],
])("%s draws a checkbox on each row and in the header", async (_name, make) => {
  const { parts, said } = await mount([make()]);
  expect(parts("checkbox")).toHaveLength(3);
  expect(parts("selection-header")).toHaveLength(1);
  expect(said).toBe("");
});

it("draws a card's checkbox in a label a finger can press", async () => {
  const { parts } = await mount([cards(), selection()], true);
  expect(parts("checkbox")).toHaveLength(2);
  expect(parts("checkbox")[0]?.closest("label")).not.toBeNull();
});

it.each([
  ["columnSelectionCheckbox()", () => columnSelectionCheckbox()],
  ["selectionStats()", () => selectionStats()],
])("%s alone draws no row checkbox", async (_name, make) => {
  const { parts, said } = await mount([make()]);
  expect(parts("row")).toHaveLength(2);
  expect(parts("checkbox")).toHaveLength(0);
  expect(parts("selection-header")).toHaveLength(0);
  expect(said).toBe("");
});

it("names selection() where a patch selects rows without the kit's checkbox", async () => {
  const { parts, said } = await mount([
    feature("mine", { selectedIds: ["a"] }) as StaticTableFeature,
  ]);
  expect(parts("checkbox")).toHaveLength(0);
  expect(said).toContain("`selection()`");
  expect(said).toContain("`/selection`");
});
