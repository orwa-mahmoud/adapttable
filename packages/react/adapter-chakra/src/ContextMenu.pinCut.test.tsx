/**
 * Pin and Cut in the context menu.
 *
 * Pin to top / Pin to bottom / Unpin appear on a row's menu when
 * `rowPinning()` is composed; Cut appears on a cell when cell navigation and
 * `onCellCut` are both wired, and asks the host only after the clipboard took
 * the text.
 */
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { contextMenuPinCutTests } from "../../react/test/kit/suites/contextMenuPinCut";
import { DataTable, kit } from "./data-table.test-utils";
import type { ColumnDef } from "./index";
import { renderChakra as renderKit } from "./test-utils";

for (const test of contextMenuPinCutTests(kit)) it(test.name, test.run);

interface Row {
  id: string;
  name: string;
}

const ROWS: Row[] = [
  { id: "1", name: "Zoe" },
  { id: "2", name: "Ada" },
];
const COLS: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (r) => r.name },
];

const cellOf = (text: string) => screen.getByText(text).closest("td")!;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("context menu pin and cut (chakra)", () => {
  it("pins a row to the bottom from its menu", () => {
    const onPinnedRowIdsChange = vi.fn();
    renderKit(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(r) => r.id}
        urlSync={false}
        forceMobile={false}
        contextMenu
        onPinnedRowIdsChange={onPinnedRowIdsChange}
      />
    );

    fireEvent.contextMenu(cellOf("Zoe"), { clientX: 5, clientY: 5 });
    fireEvent.click(screen.getByText("Pin to bottom"));

    expect(onPinnedRowIdsChange).toHaveBeenLastCalledWith({
      top: [],
      bottom: ["1"],
    });
    expect(
      document.querySelector('[data-adapttable-part="pinned-bottom"]')
    ).toHaveTextContent("Zoe");
    expect(
      document.querySelector('[data-adapttable-part="context-menu"]')
    ).toBeNull();
  });

  it.each([
    ["the menu key", { key: "ContextMenu" }],
    ["Shift+F10", { key: "F10", shiftKey: true }],
  ])("opens from %s and runs an entry reached by keyboard", async (_, open) => {
    const onPinnedRowIdsChange = vi.fn();
    renderKit(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(r) => r.id}
        urlSync={false}
        forceMobile={false}
        contextMenu
        onPinnedRowIdsChange={onPinnedRowIdsChange}
      />
    );

    fireEvent.keyDown(cellOf("Ada"), open);
    const menu = document.querySelector<HTMLElement>(
      '[data-adapttable-part="context-menu"]'
    )!;
    expect(menu).toHaveAttribute("role", "menu");
    // Chakra's menu keeps the focus and points at the entry the arrows reach.
    await waitFor(() => {
      expect(menu).toHaveFocus();
    });
    const entries = screen.getAllByRole("menuitem");
    const entry = screen.getByRole("menuitem", { name: "Pin to top" });
    expect(menu).toContainElement(entry);
    for (const reached of entries.slice(0, entries.indexOf(entry) + 1)) {
      fireEvent.keyDown(menu, { key: "ArrowDown" });
      await waitFor(() => {
        expect(menu).toHaveAttribute("aria-activedescendant", reached.id);
      });
    }
    fireEvent.keyDown(menu, { key: "Enter" });
    await waitFor(() => {
      expect(onPinnedRowIdsChange).toHaveBeenCalled();
    });

    expect(onPinnedRowIdsChange).toHaveBeenLastCalledWith({
      top: ["2"],
      bottom: [],
    });
    expect(
      document.querySelector('[data-adapttable-part="pinned-top"]')
    ).toHaveTextContent("Ada");
  });
});
