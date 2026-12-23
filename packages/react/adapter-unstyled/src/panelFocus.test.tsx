/** A panel opened from its button takes the focus and hands it back. */
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DataTable } from "./data-table.test-utils";
import type { ColumnDef } from "./index";

const COLUMNS: ColumnDef<{ id: string; name: string }>[] = [
  { key: "name", header: "Name" },
];

function mountTable(): void {
  render(
    <DataTable
      data={[{ id: "a", name: "Alice" }]}
      columns={COLUMNS}
      rowKey={(row) => row.id}
      urlSync={false}
      enableColumnMenu
      savedViews={{ storageKey: "views" }}
      filters={[{ key: "name", type: "text", label: "Name" }]}
    />
  );
}

const part = (name: string) =>
  document.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);

/** Press a button and wait until the focus sits in the panel it opened. */
async function open(
  name: RegExp,
  content: () => HTMLElement | null
): Promise<HTMLElement> {
  const button = screen.getByRole("button", { name });
  act(() => button.focus());
  fireEvent.click(button);
  await waitFor(() => {
    const panel = content()?.closest<HTMLElement>('fieldset, [role="dialog"]');
    expect(panel?.contains(document.activeElement)).toBe(true);
  });
  return button;
}

const escape = () =>
  fireEvent.keyDown(document.activeElement!, { key: "Escape" });

describe("focus follows an opened panel (unstyled)", () => {
  it.each([
    ["Columns", /columns/i, () => part("column-menu-title")],
    ["Saved views", /views/i, () => part("views-input")],
    ["Filters", /filters/i, () => screen.queryByText("Clear all")],
  ])("into %s and back on Escape", async (_, name, content) => {
    mountTable();
    const button = await open(name, content);
    escape();
    await waitFor(() => expect(button).toHaveFocus());
  });
});
