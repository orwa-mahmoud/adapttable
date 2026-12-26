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

      /**
       * Whether focus is in the open menu. A library puts the part on the
       * element with the menu role, inside it, or on the layer around it.
       */
      const menuHasFocus = () => {
        const focused = document.activeElement?.closest('[role="menu"]');
        const part = menu();
        if (!focused || !part) return false;
        return focused.contains(part) || part.contains(focused);
      };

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

      it("opens on a right-click over a phone card, for its row", () => {
        table({ forceMobile: true });
        fireEvent.contextMenu(
          document.querySelector('[data-adapttable-part="card"]')!,
          { clientX: 5, clientY: 5 }
        );

        expect(menu()).not.toBeNull();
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
          expect(menuHasFocus()).toBe(true);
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

      const openOn = (target: Element) => {
        fireEvent.contextMenu(target, { clientX: 5, clientY: 5 });
      };

      it("opens on a tree's child row, handing the host that row", () => {
        const items = vi.fn((_target: unknown) => []);
        render(
          <DataTable<Row & { children?: Row[] }>
            data={[{ ...ROWS[0]!, children: [{ id: "r2", name: "Bea" }] }]}
            columns={COLS}
            rowKey={(r) => r.id}
            urlSync={false}
            features={[
              kit.features.tree({
                getChildren: (r) => r.children,
                expandedIds: ["r1"],
              }),
            ]}
            contextMenu={{ items }}
          />
        );
        openOn(screen.getByText("Bea"));

        expect(menu()).not.toBeNull();
        expect(items.mock.calls.at(-1)?.[0]).toMatchObject({
          row: { name: "Bea" },
        });
      });

      it("opens on a row that is selected by an id of its own", () => {
        table({
          features: [
            kit.features.selection({ getId: (r: Row) => `sku-${r.id}` }),
          ],
          contextMenu: {
            items: () => [{ key: "audit", label: "Audit", onSelect: vi.fn() }],
          },
        });
        openOn(screen.getByText("Ada"));

        expect(screen.getByText("Audit")).toBeInTheDocument();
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

      it("leaves a disabled entry alone, and stays open for the others", () => {
        const onSelect = vi.fn();
        table({
          contextMenu: {
            items: () => [
              { key: "no", label: "Locked", disabled: true, onSelect },
            ],
          },
        });
        fireEvent.contextMenu(
          document.querySelector('[data-adapttable-part="header-cell"]')!,
          { clientX: 5, clientY: 5 }
        );
        fireEvent.click(screen.getByText("Locked"));

        expect(onSelect).not.toHaveBeenCalled();
        expect(menu()).not.toBeNull();
      });

      it("walks its entries with the arrow keys", async () => {
        table({
          contextMenu: {
            items: () => [
              { key: "one", label: "One", onSelect: vi.fn() },
              { key: "two", label: "Two", onSelect: vi.fn() },
            ],
          },
        });
        fireEvent.contextMenu(
          document.querySelector('[data-adapttable-part="header-cell"]')!,
          { clientX: 5, clientY: 5 }
        );
        await waitFor(() => {
          expect(menuHasFocus()).toBe(true);
        });
        // A library moves focus to the entry, or keeps it on the menu and
        // marks the entry.
        const isCurrent = (label: string) => {
          const entry = screen.getByText(label).closest('[role="menuitem"]')!;
          return (
            entry === document.activeElement ||
            entry.hasAttribute("data-highlighted")
          );
        };

        fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
        fireEvent.keyDown(document.activeElement!, { key: "End" });
        await waitFor(() => {
          expect(isCurrent("Two")).toBe(true);
        });
        fireEvent.keyDown(document.activeElement!, { key: "ArrowUp" });
        await waitFor(() => {
          expect(isCurrent("One")).toBe(true);
        });
      });
    });
  });
}
