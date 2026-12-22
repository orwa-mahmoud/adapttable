/** A table sizes a column to its content with and without the column menu. */
import { slotRender } from "@adapttable/core/binding";
import { afterEach, expect, it, vi } from "vitest";
import { effectScope } from "vue";

import { columnMenu } from "../src/features/columnMenu";
import { extendFeature } from "../src/features/tableFeature";
import { useDataTableShell } from "../src/useDataTableShell";

interface Row {
  id: string;
  name: string;
}

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

const menu = columnMenu();

it.each([
  { name: "without the column menu", features: [] },
  {
    name: "with the column menu",
    features: [
      extendFeature(
        menu,
        (menu.requiredSlots ?? []).map((slot) => slotRender(slot, () => null))
      ),
    ],
  },
])("sizes a column to its widest cell $name", async ({ features }) => {
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(180);
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(100);
  const root = document.createElement("table");
  root.innerHTML =
    '<tbody><tr><td data-column-key="name">A long name</td></tr></tbody>';
  document.body.append(root);
  const scope = effectScope();
  const shell = scope.run(() =>
    useDataTableShell<Row>(() => ({
      data: [{ id: "a", name: "A long name" }],
      columns: [{ key: "name" }],
      rowKey: (row) => row.id,
      urlSync: false,
      features,
    }))
  );
  if (!shell) throw new Error("No shell");
  shell.table.autoSizeColumn(root, "name");
  // The clipped width, 180, and the 24 pixels of breathing room.
  await vi.waitFor(() =>
    expect(shell.table.layout.value.state.widths.name).toBe(204)
  );
  scope.stop();
});
