import { act, fireEvent, render } from "@testing-library/react";
import { expect, it } from "vitest";

import { DataTable } from "./data-table.test-utils";

const part = (name: string) =>
  document.querySelector(`[data-adapttable-part="${name}"]`);

it.each([
  ["a card", true, "44px"],
  ["a table row", false, ""],
])("edits %s in a field of its own height", (_, mobile, minHeight) => {
  render(
    <DataTable
      data={[{ id: "1", name: "Ada" }]}
      columns={[{ key: "name", header: "Name", editable: true }]}
      rowKey={(row) => row.id}
      urlSync={false}
      forceMobile={mobile}
      onCellEdit={() => undefined}
    />
  );
  act(() => fireEvent.doubleClick(part("edit-cell-activate")!));
  const editor = part("edit-cell-editor");
  expect(editor).toBeInstanceOf(HTMLInputElement);
  expect((editor as HTMLInputElement).style.minHeight).toBe(minHeight);
});
