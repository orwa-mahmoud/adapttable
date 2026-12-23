import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef } from "@adapttable/react";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `findWithNav.test.tsx` suite: behaviour every React kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function findWithNavTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { Table: DataTable, render } = kit;
  const { cellNavigation, findInTable } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    /**
     * Find with cell navigation: walking the matches moves the grid's focus — the
     * focus is what brings the cell into view — and the count is spoken.
     */

    interface Row {
      id: string;
      name: string;
    }

    const ROWS: Row[] = [
      { id: "1", name: "Ada" },
      { id: "2", name: "Zoe" },
      { id: "3", name: "Adam" },
    ];
    const COLS: ColumnDef<Row>[] = [
      { key: "name", header: "Name", accessor: (r) => r.name },
    ];

    const part = (name: string) =>
      document.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);
    const findInput = () =>
      document.querySelector<HTMLInputElement>(
        '[data-adapttable-part="find-bar"] input'
      )!;
    const current = () =>
      document.querySelector<HTMLElement>("[data-cell-match-current]");
    const gridCell = (row: number, col: number) =>
      document.querySelector<HTMLElement>(`[data-grid-cell="${row}:${col}"]`)!;

    const tableOf = (data: Row[]) => (
      <DataTable<Row>
        data={data}
        columns={COLS}
        rowKey={(r) => r.id}
        urlSync={false}
        forceMobile={false}
        features={[cellNavigation(), findInTable({ button: true })]}
      />
    );
    const table = () => render(tableOf(ROWS));

    /** Type as a person does: each key goes to whatever holds focus. */
    const type = async (word: string) => {
      for (const letter of word) {
        const target = document.activeElement;
        if (target instanceof HTMLInputElement) {
          fireEvent.change(target, {
            target: { value: target.value + letter },
          });
        }
        await act(() => Promise.resolve());
      }
    };
    const openFind = () => {
      fireEvent.click(part("find-button")!);
      act(() => findInput().focus());
    };

    describe(`find with cell navigation (${kit.name})`, () => {
      it("opens from the toolbar control", () => {
        table();
        fireEvent.click(part("find-button")!);
        expect(part("find-bar")).not.toBeNull();
      });

      it.each([
        ["Ctrl", { ctrlKey: true }],
        ["Cmd", { metaKey: true }],
      ] as const)("opens on %s+F with focus on a cell", (_, modifier) => {
        table();
        act(() => gridCell(0, 0).focus());
        fireEvent.keyDown(gridCell(0, 0), { key: "f", ...modifier });
        expect(part("find-bar")).not.toBeNull();
      });

      it("walks the matches by moving grid focus to the current one", async () => {
        table();
        fireEvent.click(part("find-button")!);
        fireEvent.change(findInput(), { target: { value: "ad" } });

        await waitFor(() => {
          expect(current()).toHaveTextContent("Ada");
        });
        expect(part("find-count")).toHaveTextContent("1 of 2");
        expect(part("find-count")?.tagName).toBe("OUTPUT");

        fireEvent.click(part("find-next")!);
        await waitFor(() => {
          expect(current()).toHaveTextContent("Adam");
          expect(document.activeElement).toBe(current());
        });
        expect(part("find-count")).toHaveTextContent("2 of 2");

        fireEvent.keyDown(findInput(), { key: "Enter" });
        await waitFor(() => {
          expect(current()).toHaveTextContent("Ada");
        });
        expect(document.activeElement).toBe(current());
      });

      it("keeps the caret in the find box for the whole word", async () => {
        table();
        openFind();
        await type("adam");
        expect(findInput()).toHaveValue("adam");
        expect(document.activeElement).toBe(findInput());
        expect(part("find-count")).toHaveTextContent("1 of 1");

        fireEvent.keyDown(findInput(), { key: "Enter" });
        await waitFor(() => {
          expect(document.activeElement).toBe(current());
        });
        expect(current()).toHaveTextContent("Adam");
      });

      it("hands focus to the match when Escape closes the bar", async () => {
        table();
        openFind();
        await type("adam");
        fireEvent.keyDown(findInput(), { key: "Escape" });
        await waitFor(() => {
          expect(document.activeElement).toBe(gridCell(2, 0));
        });
        expect(part("find-bar")).toBeNull();
      });

      it("leaves focus elsewhere on the page when rows arrive", async () => {
        const page = (data: Row[]) => (
          <>
            <input aria-label="Notes" />
            {tableOf(data)}
          </>
        );
        const view = render(page(ROWS));
        openFind();
        await type("adam");
        fireEvent.keyDown(findInput(), { key: "Enter" });
        await waitFor(() => {
          expect(document.activeElement).toBe(current());
        });

        const notes = screen.getByLabelText("Notes");
        act(() => notes.focus());
        view.rerender(page([{ id: "0", name: "Bea" }, ...ROWS]));
        await waitFor(() => {
          expect(gridCell(3, 0)).toBe(current());
        });
        expect(document.activeElement).toBe(notes);
      });
    });
  });
}
