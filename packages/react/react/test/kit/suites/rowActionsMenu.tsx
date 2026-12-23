import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef } from "@adapttable/react";
import { fireEvent, screen } from "@testing-library/react";
import { expect, vi } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `RowActions.menu.test.tsx` suite: behaviour every React kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function rowActionsMenuTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  return collectConformanceTests(({ describe, it }) => {
    /**
     * Row actions collapsed into their own menu.
     *
     * The inline strip and the overflow menu are separate components in every
     * kit, so a kit can pass the strip's tests while its menu never runs an
     * action, never states why one is unavailable, and never keeps the click off
     * the row underneath.
     */

    interface Row {
      id: string;
      name: string;
    }

    const ROWS: Row[] = [{ id: "1", name: "Ada" }];
    const COLS: ColumnDef<Row>[] = [
      { key: "name", header: "Name", accessor: (r) => r.name },
    ];

    const part = (name: string) =>
      document.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);

    interface Options {
      readonly onEdit?: () => void;
      readonly onRowClick?: () => void;
      readonly onDelete?: () => void;
      readonly blockDelete?: boolean;
    }

    function table({
      onEdit,
      onDelete,
      onRowClick,
      blockDelete,
    }: Options = {}): void {
      render(
        <DataTable
          data={ROWS}
          columns={COLS}
          rowKey={(r) => r.id}
          urlSync={false}
          onRowClick={onRowClick}
          rowActionsLayout="menu"
          rowActions={[
            {
              key: "edit",
              label: "Edit",
              onClick: onEdit ?? (() => undefined),
            },
            {
              key: "delete",
              label: "Delete",
              onClick: onDelete ?? (() => undefined),
              disabledReason: () =>
                blockDelete === true
                  ? "Archived rows cannot be deleted"
                  : undefined,
            },
          ]}
        />
      );
    }

    async function openActions(): Promise<void> {
      const trigger = part("row-actions-trigger");
      expect(trigger).not.toBeNull();
      fireEvent.pointerDown(trigger!, { button: 0 });
      fireEvent.click(trigger!);
      await screen.findByText("Edit");
    }

    describe(`row actions menu (${kit.name})`, () => {
      it("names itself and runs the action it was opened for", async () => {
        const onEdit = vi.fn();
        table({ onEdit });
        expect(part("row-actions-trigger")).toHaveAccessibleName("Row actions");
        await openActions();
        fireEvent.click(screen.getByText("Edit"));
        expect(onEdit).toHaveBeenCalledTimes(1);
      });

      it("says why an action is unavailable instead of hiding it", async () => {
        table({ blockDelete: true });
        await openActions();
        const entry = screen.getByText("Delete").closest("[title]");
        expect(entry).toHaveAttribute(
          "title",
          "Archived rows cannot be deleted"
        );
        // A title needs a pointer that hovers; the words are on the entry.
        expect(entry).toHaveTextContent("Archived rows cannot be deleted");
      });

      it("does not run an unavailable action", async () => {
        const onDelete = vi.fn();
        table({ blockDelete: true, onDelete });
        await openActions();
        fireEvent.click(screen.getByText("Delete"));
        expect(onDelete).not.toHaveBeenCalled();
      });

      it("keeps the row's own click handler out of it", async () => {
        const onRowClick = vi.fn();
        const onEdit = vi.fn();
        table({ onEdit, onRowClick });
        await openActions();
        fireEvent.click(screen.getByText("Edit"));
        expect(onEdit).toHaveBeenCalledTimes(1);
        expect(onRowClick).not.toHaveBeenCalled();
      });
    });
  });
}
