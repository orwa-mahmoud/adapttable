import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { commandPaletteTests } from "../../react/test/kit/suites/commandPalette";
import { DataTable, kit } from "./data-table.test-utils";
import type { ColumnDef } from "./index";

for (const test of commandPaletteTests(kit)) it(test.name, test.run);

interface Row {
  id: string;
  name: string;
}
const ROWS: Row[] = [{ id: "r1", name: "Ada" }];
const COLS: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (r) => r.name },
];

/**
 * The palette, opened the way a user opens it.
 *
 * A palette whose shortcut was never bound simply never appears — nothing
 * on screen is missing, and no error is thrown. Only pressing the chord
 * against a real table says whether it is wired.
 */
describe("command palette (antd)", () => {
  const onPrint = vi.fn();
  const table = (extra?: Record<string, unknown>) =>
    render(
      <>
        <DataTable
          data={ROWS}
          columns={COLS}
          rowKey={(r) => r.id}
          urlSync={false}
          commandPalette
          onPrint={onPrint}
          {...extra}
        />
      </>
    );

  const palette = () =>
    document.querySelector('[data-adapttable-part="command-palette"]');
  // Scoped by part: a table renders its own comboboxes, so the role alone
  // is ambiguous.

  it("opens in antd's own modal, named for a screen reader", () => {
    table();
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveClass("ant-modal");
    // antd gives every generated id one fixed value under a test run, so the
    // name is followed inside the dialog.
    const title = within(dialog).getByText("Command palette");
    expect(title.closest("[id]")?.id).toBe(
      dialog.getAttribute("aria-labelledby")
    );
    expect(palette()).toContainElement(dialog);
  });

  it("keeps the search box and the list inside the modal", () => {
    table();
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });

    const dialog = screen.getByRole("dialog");
    const input = document.querySelector(
      '[data-adapttable-part="command-input"]'
    );
    expect(dialog).toContainElement(input as HTMLElement);
    expect(input).toHaveFocus();
  });

  it("binds nothing when the prop is absent", () => {
    table({ commandPalette: undefined });
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });

    expect(palette()).toBeNull();
  });
});
