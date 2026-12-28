import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef } from "@adapttable/react";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, vi } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `rowEditing.test.tsx` suite: behaviour every React kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function rowEditingTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  return collectConformanceTests(({ describe, it }) => {
    interface Task {
      id: string;
      title: string;
      points: number;
    }

    const ROWS: Task[] = [
      { id: "1", title: "Ship", points: 3 },
      { id: "2", title: "Test", points: 5 },
    ];
    const COLS: ColumnDef<Task>[] = [
      {
        key: "title",
        header: "Title",
        accessor: (r) => r.title,
        editable: true,
      },
      {
        key: "points",
        header: "Points",
        accessor: (r) => r.points,
        editable: true,
        editor: "number",
      },
    ];

    const editors = () => [
      ...document.querySelectorAll<HTMLInputElement>(
        '[data-adapttable-part="edit-cell-editor"]'
      ),
    ];
    const part = (name: string) =>
      document.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);

    /**
     * Editing a row as one unit.
     *
     * The mode exists for a row whose fields constrain each other, so the promise is
     * about the commit: every field opens together and the host hears once. These
     * check that promise from the outside.
     */
    describe(`row editing (${kit.name})`, () => {
      const table = (extra?: Record<string, unknown>) => {
        const onRowEdit = vi.fn();
        const drawn = () => (
          <DataTable
            data={ROWS}
            columns={COLS}
            rowKey={(r) => r.id}
            urlSync={false}
            rowEditing
            onRowEdit={onRowEdit}
            {...extra}
          />
        );
        const { rerender } = render(drawn());
        return { onRowEdit, redraw: () => rerender(drawn()) };
      };
      const openFirstRow = () => {
        fireEvent.click(
          document.querySelectorAll<HTMLElement>(
            '[data-adapttable-part="row-edit-begin"]'
          )[0]!
        );
      };

      for (const mobile of [false, true]) {
        it.each(["retry", "cancel"])(
          `keeps a failed save visible and its draft recoverable (${mobile ? "phone" : "desktop"}, %s)`,
          async (recovery) => {
            const onRowEdit = vi
              .fn()
              .mockRejectedValueOnce(new Error("Row save refused"));
            table({ forceMobile: mobile, onRowEdit });
            openFirstRow();
            fireEvent.change(editors()[0]!, { target: { value: "Ship it" } });
            fireEvent.click(part("row-edit-save")!);
            await waitFor(() =>
              expect(part("row-edit-error")).toHaveTextContent(
                "Row save refused"
              )
            );
            expect(part("row-edit-error")).toHaveRole("status");
            expect(editors()[0]!.value).toBe("Ship it");
            if (recovery === "retry") {
              fireEvent.click(part("row-edit-save")!);
              await waitFor(() => expect(editors()).toHaveLength(0));
              expect(onRowEdit).toHaveBeenCalledTimes(2);
              expect(onRowEdit).toHaveBeenLastCalledWith(ROWS[0], {
                title: "Ship it",
              });
            } else {
              fireEvent.click(part("row-edit-cancel")!);
              expect(onRowEdit).toHaveBeenCalledOnce();
              expect(editors()).toHaveLength(0);
              expect(screen.getByText("Ship")).toBeInTheDocument();
            }
            expect(part("row-edit-error")).toBeNull();
          }
        );
      }

      it("offers one control per row and opens none of them", () => {
        table();
        expect(
          document.querySelectorAll('[data-adapttable-part="row-edit-begin"]')
        ).toHaveLength(2);
        expect(editors()).toHaveLength(0);
      });

      it.each([false, true])("names each field after its column", (phone) => {
        table({ forceMobile: phone });
        openFirstRow();
        expect(
          screen.getByRole("textbox", { name: "Edit cell: Title" })
        ).toBeInTheDocument();
        expect(
          screen.getByLabelText("Edit cell: Points", { selector: "input" })
        ).toBeInTheDocument();
      });

      it("opens every editable field in the row at once", () => {
        table();
        openFirstRow();
        // Both columns, seeded from the row — not one cell at a time.
        expect(editors().map((input) => input.value)).toEqual(["Ship", "3"]);
        // And only that row.
        expect(
          document.querySelectorAll('[data-adapttable-part="row-edit-begin"]')
        ).toHaveLength(1);
      });

      it("tells the host once, with one patch of what changed", () => {
        const { onRowEdit } = table();
        openFirstRow();
        fireEvent.change(editors()[0]!, { target: { value: "Ship it" } });
        fireEvent.change(editors()[1]!, { target: { value: "8" } });
        fireEvent.click(part("row-edit-save")!);
        expect(onRowEdit).toHaveBeenCalledExactlyOnceWith(ROWS[0], {
          title: "Ship it",
          points: 8,
        });
        // Closed, back to the row's own control.
        expect(editors()).toHaveLength(0);
      });

      it("refuses a row a row rule rejects and marks the field", async () => {
        const { onRowEdit } = table({
          validateRow: (row: Task) =>
            row.points < 0
              ? { points: "Points cannot be negative" }
              : undefined,
        });
        openFirstRow();
        fireEvent.change(editors()[1]!, { target: { value: "-1" } });
        fireEvent.click(part("row-edit-save")!);
        await waitFor(() => {
          expect(part("row-edit-error")).toHaveTextContent(
            "Points cannot be negative"
          );
          expect(part("row-edit-error")).toBeVisible();
        });
        expect(onRowEdit).not.toHaveBeenCalled();
        expect(editors()).toHaveLength(2);
        // The field names its reason, and the reason is on the page once.
        const field = document.querySelector('[aria-invalid="true"]');
        const reason = field?.getAttribute("aria-describedby") ?? "";
        const described = document.querySelectorAll(
          `[id="${CSS.escape(reason)}"]`
        );
        expect(described).toHaveLength(1);
        expect(described[0]).toHaveTextContent("Points cannot be negative");
      });

      it("throws the drafts away on cancel", () => {
        const { onRowEdit } = table();
        openFirstRow();
        fireEvent.change(editors()[0]!, { target: { value: "Ship it" } });
        fireEvent.click(part("row-edit-cancel")!);
        expect(onRowEdit).not.toHaveBeenCalled();
        expect(editors()).toHaveLength(0);
        // The cell shows what it always did.
        expect(screen.getByText("Ship")).toBeInTheDocument();
      });

      it("saves the row on Enter and cancels on Escape, from any field", () => {
        const { onRowEdit } = table();
        openFirstRow();
        fireEvent.change(editors()[1]!, { target: { value: "13" } });
        fireEvent.keyDown(editors()[1]!, { key: "Enter" });
        expect(onRowEdit).toHaveBeenCalledExactlyOnceWith(ROWS[0], {
          points: 13,
        });

        openFirstRow();
        fireEvent.change(editors()[0]!, { target: { value: "nope" } });
        fireEvent.keyDown(editors()[0]!, { key: "Escape" });
        expect(onRowEdit).toHaveBeenCalledOnce();
        expect(editors()).toHaveLength(0);
      });

      it("says nothing when the reader saves an untouched row", () => {
        const { onRowEdit } = table();
        openFirstRow();
        fireEvent.click(part("row-edit-save")!);
        expect(onRowEdit).not.toHaveBeenCalled();
      });

      it("moves the open row rather than opening two", () => {
        table();
        openFirstRow();
        fireEvent.click(part("row-edit-begin")!);
        // One row's worth of editors, and it is the second row's.
        expect(editors().map((input) => input.value)).toEqual(["Test", "5"]);
      });

      it("renders no row controls without the props", () => {
        render(
          <DataTable
            data={ROWS}
            columns={COLS}
            rowKey={(r) => r.id}
            urlSync={false}
          />
        );
        expect(part("row-edit-begin")).toBeNull();
      });

      it.each([
        { forceMobile: false, editHistory: false },
        { forceMobile: true, editHistory: false },
        { forceMobile: false, editHistory: true },
        { forceMobile: true, editHistory: true },
      ])(
        "marks the field that stopped a save, phone cards $forceMobile, undo $editHistory",
        (options) => {
          const { onRowEdit, redraw } = table({
            ...options,
            columns: COLS.map((column) =>
              column.key === "title"
                ? {
                    ...column,
                    validate: (value: unknown) =>
                      String(value).trim() === ""
                        ? "Name the task."
                        : undefined,
                  }
                : column
            ),
          });
          openFirstRow();
          fireEvent.change(editors()[0]!, { target: { value: "" } });
          redraw();
          fireEvent.click(part("row-edit-save")!);
          expect(editors()[0]).toHaveAttribute("aria-invalid", "true");
          expect(screen.getAllByText("Name the task.")).not.toHaveLength(0);
          expect(onRowEdit).not.toHaveBeenCalled();
        }
      );

      it("keeps the same promise on a mobile card", () => {
        const { onRowEdit } = table({ forceMobile: true });
        openFirstRow();
        expect(editors().map((input) => input.value)).toEqual(["Ship", "3"]);
        fireEvent.change(editors()[0]!, { target: { value: "Ship it" } });
        fireEvent.click(part("row-edit-save")!);
        expect(onRowEdit).toHaveBeenCalledExactlyOnceWith(ROWS[0], {
          title: "Ship it",
        });
      });
    });
  });
}
