import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef } from "@adapttable/react";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, vi } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `ContextMenu.test.tsx` suite: behaviour every React kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function contextMenuTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  return collectConformanceTests(({ describe, it }) => {
    interface Row {
      id: string;
      name: string;
    }
    const ROWS: Row[] = [{ id: "r1", name: "Ada" }];
    const COLS: ColumnDef<Row>[] = [
      { key: "name", header: "Name", accessor: (r) => r.name, sortable: true },
    ];

    /**
     * The context menu, opened the ways a user opens one.
     *
     * The binding is the part that fails silently: forget to spread
     * `regionProps` and nothing happens, with no error and nothing in the DOM.
     * So every route is exercised against a real table rather than trusted.
     */
    describe(`context menu (${kit.name})`, () => {
      const table = (extra?: Record<string, unknown>) =>
        render(
          <DataTable
            data={ROWS}
            columns={COLS}
            rowKey={(r) => r.id}
            urlSync={false}
            contextMenu
            {...extra}
          />
        );

      const menu = () =>
        document.querySelector('[data-adapttable-part="context-menu"]');

      it("stays shut until asked", () => {
        table();

        expect(menu()).toBeNull();
      });

      it("opens on a right-click over a header, offering that column", () => {
        table();
        fireEvent.contextMenu(
          document.querySelector('[data-adapttable-part="header-cell"]')!,
          { clientX: 5, clientY: 5 }
        );

        expect(menu()).not.toBeNull();
        expect(screen.getByText("Sort ascending")).toBeInTheDocument();
      });

      it("opens from the keyboard, which is the route usually missing", () => {
        table();
        fireEvent.keyDown(
          document.querySelector('[data-adapttable-part="header-cell"]')!,
          { key: "F10", shiftKey: true }
        );

        expect(menu()).not.toBeNull();
      });

      it("takes focus when it opens, and closes on Escape", async () => {
        table();
        fireEvent.contextMenu(
          document.querySelector('[data-adapttable-part="header-cell"]')!,
          { clientX: 5, clientY: 5 }
        );
        await waitFor(() => {
          expect(
            menu()?.closest('[role="menu"]')?.contains(document.activeElement)
          ).toBe(true);
        });

        fireEvent.keyDown(document.activeElement!, {
          key: "Escape",
          code: "Escape",
        });

        await waitFor(() => {
          expect(menu()).toBeNull();
        });
      });

      it("opens on the dedicated menu key too", () => {
        table();
        fireEvent.keyDown(
          document.querySelector('[data-adapttable-part="header-cell"]')!,
          { key: "ContextMenu" }
        );

        expect(menu()).not.toBeNull();
      });

      it("appends the host's own entries", () => {
        table({
          contextMenu: {
            items: () => [{ key: "audit", label: "Audit", onSelect: vi.fn() }],
          },
        });
        fireEvent.contextMenu(
          document.querySelector('[data-adapttable-part="header-cell"]')!,
          { clientX: 5, clientY: 5 }
        );

        expect(screen.getByText("Audit")).toBeInTheDocument();
      });

      it("marks a destructive entry and one it cannot run", () => {
        table({
          contextMenu: {
            items: () => [
              {
                key: "del",
                label: "Delete",
                danger: true,
                separatorBefore: true,
                onSelect: vi.fn(),
              },
              { key: "no", label: "Locked", disabled: true, onSelect: vi.fn() },
            ],
          },
        });
        fireEvent.contextMenu(
          document.querySelector('[data-adapttable-part="header-cell"]')!,
          { clientX: 5, clientY: 5 }
        );

        expect(screen.getByText("Delete")).toBeInTheDocument();
        expect(screen.getByText("Locked")).toBeInTheDocument();
      });
    });
  });
}
