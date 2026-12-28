import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef } from "@adapttable/react";
import { act, fireEvent } from "@testing-library/react";
import { expect, vi } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `editors.test.tsx` suite: behaviour every React kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function editorsTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  return collectConformanceTests(({ describe, it }) => {
    interface Shift {
      id: string;
      approved: boolean;
      day: string;
      startsAt: string;
      reviewedAt: string;
      tags: string[];
      team: string;
    }

    const ROWS: Shift[] = [
      {
        id: "1",
        approved: false,
        day: "2026-08-13",
        startsAt: "09:30",
        reviewedAt: "2026-08-13T14:05",
        tags: ["urgent"],
        team: "core",
      },
    ];

    const COLS: ColumnDef<Shift>[] = [
      {
        key: "approved",
        header: "Approved",
        editable: true,
        editor: "boolean",
      },
      { key: "day", header: "Day", editable: true, editor: "date" },
      { key: "startsAt", header: "Starts", editable: true, editor: "time" },
      {
        key: "reviewedAt",
        header: "Reviewed",
        editable: true,
        editor: "datetime",
      },
      {
        key: "tags",
        header: "Tags",
        editable: true,
        editor: {
          type: "multi-select",
          options: ["urgent", "billable", "remote"],
        },
      },
      // Appended, so every open(index) above keeps the cell it means.
      {
        key: "team",
        header: "Team",
        editable: true,
        editor: {
          type: "select",
          options: [
            { value: "core", label: "Core" },
            { value: "web", label: "Web" },
          ],
        },
      },
    ];

    const activates = () =>
      document.querySelectorAll<HTMLElement>(
        '[data-adapttable-part="edit-cell-activate"]'
      );
    const editor = () =>
      document.querySelector<HTMLElement>(
        '[data-adapttable-part="edit-cell-editor"]'
      )!;

    /**
     * The editors beyond text, number and select.
     *
     * Each one uses the platform's own control, so what matters is the round trip:
     * the stored value seeds the editor in the shape that control holds, and what it
     * commits is a value the host can store back without parsing.
     */
    /**
     * A commit's save-state bookkeeping settles in a microtask after the host's
     * handler has already run. Flushing it inside `act` keeps that update inside
     * the test, which is what React asks for.
     */
    const settleCommit = () => act(() => Promise.resolve());

    describe(`editor set (${kit.name})`, () => {
      const table = () => {
        const onCellEdit = vi.fn();
        render(
          <DataTable
            data={ROWS}
            columns={COLS}
            rowKey={(r) => r.id}
            urlSync={false}
            onCellEdit={onCellEdit}
          />
        );
        return { onCellEdit };
      };
      const open = (index: number) => {
        fireEvent.doubleClick(activates()[index]!);
      };

      it("seeds a date editor with the day it holds, and commits one back", async () => {
        const { onCellEdit } = table();
        open(1);
        expect(editor()).toHaveAttribute("type", "date");
        expect(editor()).toHaveValue("2026-08-13");
        fireEvent.change(editor(), { target: { value: "2026-09-01" } });
        fireEvent.keyDown(editor(), { key: "Enter" });
        await settleCommit();
        expect(onCellEdit).toHaveBeenCalledExactlyOnceWith(
          ROWS[0],
          "day",
          "2026-09-01"
        );
      });

      it("shows no other choice for a value that is none of them", () => {
        render(
          <DataTable
            data={[{ ...ROWS[0]!, team: "retired" }]}
            columns={COLS}
            rowKey={(r) => r.id}
            onCellEdit={vi.fn()}
          />
        );
        open(5);
        const field = editor();
        const native = field.matches("select")
          ? field
          : field.querySelector("select");
        // A native select left without its value shows its first option.
        if (native) expect(native).toHaveValue("retired");
        else expect(field).not.toHaveTextContent("Core");
      });

      it("uses the platform's time control", async () => {
        const { onCellEdit } = table();
        open(2);
        expect(editor()).toHaveAttribute("type", "time");
        expect(editor()).toHaveValue("09:30");
        fireEvent.change(editor(), { target: { value: "07:15" } });
        fireEvent.keyDown(editor(), { key: "Enter" });
        await settleCommit();
        expect(onCellEdit).toHaveBeenCalledExactlyOnceWith(
          ROWS[0],
          "startsAt",
          "07:15"
        );
      });

      it("uses the platform's datetime control", async () => {
        const { onCellEdit } = table();
        open(3);
        expect(editor()).toHaveAttribute("type", "datetime-local");
        expect(editor()).toHaveValue("2026-08-13T14:05");
        fireEvent.change(editor(), { target: { value: "2026-08-14T08:00" } });
        fireEvent.keyDown(editor(), { key: "Enter" });
        await settleCommit();
        expect(onCellEdit).toHaveBeenCalledExactlyOnceWith(
          ROWS[0],
          "reviewedAt",
          "2026-08-14T08:00"
        );
      });
    });
  });
}
