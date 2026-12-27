import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef } from "@adapttable/react";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, vi } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `ContextMenu.actions.test.tsx` suite: behaviour every React kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function contextMenuActionsTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  return collectConformanceTests(({ describe, it, afterEach }) => {
    /**
     * What the built-in context-menu entries actually do.
     *
     * Opening the menu proves the binding; choosing an entry proves the wiring
     * behind it. Each kit passes its own handlers down to the live gate, so a
     * mis-wired entry — sorting the wrong column, hiding nothing, opening no
     * filter surface — is only visible from a real table.
     */

    interface Row {
      id: string;
      name: string;
      team: string;
    }

    const ROWS: Row[] = [
      { id: "1", name: "Zoe", team: "Core" },
      { id: "2", name: "Ada", team: "Docs" },
    ];
    const COLS: ColumnDef<Row>[] = [
      {
        key: "name",
        header: "Name",
        accessor: (r) => r.name,
        sortable: true,
        filter: { type: "text" },
      },
      { key: "team", header: "Team", accessor: (r) => r.team, sortable: true },
    ];

    const part = (name: string) =>
      document.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);

    const headerCells = () => [
      ...document.querySelectorAll<HTMLElement>(
        '[data-adapttable-part="header-cell"]'
      ),
    ];

    const bodyText = () =>
      [
        ...document.querySelectorAll<HTMLElement>(
          '[data-adapttable-part="cell"]'
        ),
      ].map((cell) => cell.textContent ?? "");

    function table(): void {
      render(
        <DataTable
          data={ROWS}
          columns={COLS}
          rowKey={(r) => r.id}
          urlSync={false}
          cellNavigation
          contextMenu
          filters={[{ key: "name", type: "text", label: "Name" }]}
        />
      );
    }

    /** Open the menu over a column's header cell. */
    function openOnHeader(columnKey: string): void {
      const header = headerCells().find(
        (cell) => cell.dataset.columnKey === columnKey
      );
      fireEvent.contextMenu(header!, { clientX: 5, clientY: 5 });
    }

    /** Open the menu over a header cell, the first by default, and choose. */
    function chooseOnHeader(label: string, columnKey = COLS[0]!.key): void {
      table();
      openOnHeader(columnKey);
      fireEvent.click(screen.getByText(label));
    }

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    describe(`context menu entries (${kit.name})`, () => {
      it("sorts the column the menu was opened over", async () => {
        chooseOnHeader("Sort ascending");
        await waitFor(() => {
          expect(headerCells()[0]).toHaveAttribute("aria-sort", "ascending");
        });
        expect(bodyText()[0]).toBe("Ada");
      });

      it("hides the column the menu was opened over", async () => {
        chooseOnHeader("Hide column");
        await waitFor(() => {
          expect(headerCells()).toHaveLength(1);
        });
        expect(headerCells()[0]?.textContent).toContain("Team");
      });

      it("pins the column the menu was opened over, and offers to unpin it", async () => {
        const { key } = COLS[1]!;
        const header = () =>
          headerCells().find((cell) => cell.dataset.columnKey === key);
        chooseOnHeader("Pin to start", key);
        await waitFor(() => {
          expect(header()).toHaveStyle({ position: "sticky" });
        });
        openOnHeader(key);
        fireEvent.click(await screen.findByText("Unpin"));
        await waitFor(() => {
          expect(header()).not.toHaveStyle({ position: "sticky" });
        });
      });

      it("opens the filter surface for that column", async () => {
        chooseOnHeader("Filter column");
        await waitFor(() => {
          expect(part("filters-form")).not.toBeNull();
        });
      });

      it("copies the selected cells from a cell menu", async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        vi.stubGlobal("navigator", { clipboard: { writeText } });
        table();
        const cell = document.querySelector<HTMLElement>(
          '[data-grid-cell="0:0"]'
        )!;
        cell.focus();
        fireEvent.keyDown(cell, { key: "ArrowRight", shiftKey: true });
        fireEvent.contextMenu(cell, { clientX: 5, clientY: 5 });
        fireEvent.click(screen.getByText("Copy"));
        await waitFor(() => {
          expect(writeText).toHaveBeenCalledWith("Zoe\tCore");
        });
      });
    });
  });
}
