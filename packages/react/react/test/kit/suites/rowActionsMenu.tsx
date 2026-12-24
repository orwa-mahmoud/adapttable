import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type {
  ColumnDef,
  ConfirmHandler,
  RowActionsLayout,
} from "@adapttable/react";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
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
      readonly confirm?: ConfirmHandler;
      readonly layout?: RowActionsLayout;
    }

    function table({
      onEdit,
      onDelete,
      onRowClick,
      blockDelete,
      confirm,
      layout = "menu",
    }: Options = {}): void {
      render(
        <DataTable
          data={ROWS}
          columns={COLS}
          rowKey={(r) => r.id}
          urlSync={false}
          onRowClick={onRowClick}
          confirm={confirm}
          rowActionsLayout={layout}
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
              confirm: confirm
                ? {
                    title: "Delete Ada?",
                    message: () => "This cannot be undone.",
                    confirmLabel: "Yes, delete",
                  }
                : undefined,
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

      it("says why an action in the row itself is unavailable", () => {
        const onDelete = vi.fn();
        table({ blockDelete: true, onDelete, layout: "buttons" });
        const blocked = screen.getByRole("button", { name: "Delete" });
        expect(blocked).toBeDisabled();
        expect(blocked).toHaveAccessibleDescription(
          "Archived rows cannot be deleted"
        );
        fireEvent.click(blocked);
        expect(onDelete).not.toHaveBeenCalled();
        expect(
          screen.getByRole("button", { name: "Edit" })
        ).not.toHaveAccessibleDescription();
      });

      it("does not run an unavailable action", async () => {
        const onDelete = vi.fn();
        table({ blockDelete: true, onDelete });
        await openActions();
        fireEvent.click(screen.getByText("Delete"));
        expect(onDelete).not.toHaveBeenCalled();
      });

      it("asks before an action that wants a yes, and runs it only on one", async () => {
        const onDelete = vi.fn();
        const confirm = vi.fn<ConfirmHandler>();
        table({ onDelete, confirm });
        await openActions();
        fireEvent.click(screen.getByText("Delete"));
        await waitFor(() => expect(confirm).toHaveBeenCalledTimes(1));
        const [request] = confirm.mock.calls[0]!;
        expect(request).toMatchObject({
          title: "Delete Ada?",
          confirmLabel: "Yes, delete",
        });
        expect(onDelete).not.toHaveBeenCalled();

        act(() => request.onConfirm());
        await waitFor(() => expect(onDelete).toHaveBeenCalledTimes(1));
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
