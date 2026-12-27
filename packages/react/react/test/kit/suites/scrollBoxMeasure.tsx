import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import {
  type ColumnDef,
  createMemoryAdapter,
  useFrontendData,
} from "@adapttable/react";
import { fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { expect, vi } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `DataTable.scrollBox.test.tsx` suite: the box a desktop table
 * scrolls in is measured when it mounts or resizes, not each time the table
 * renders again.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function scrollBoxMeasureTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  return collectConformanceTests(({ describe, it, afterEach }) => {
    interface Row {
      id: string;
      name: string;
    }
    const ROWS: Row[] = [
      { id: "a", name: "Alice" },
      { id: "b", name: "Bob" },
    ];
    const COLUMNS: ColumnDef<Row>[] = [
      { key: "name", header: "Name", accessor: (r) => r.name },
    ];
    const rowKey = (row: Row) => row.id;
    const bulkActions = [
      { key: "export", label: "Export", onClick: () => undefined },
    ];
    const isScrollBox = (element: Element) =>
      element.getAttribute("data-adapttable-part") === "scroll-box";

    /**
     * Records the elements observed and the elements whose width is read. A
     * kit may name its scroll box after it is first observed, so which of them
     * is the scroll box is asked when the counts are read.
     */
    function watchScrollBox() {
      const observed: Element[] = [];
      const read: Element[] = [];
      vi.stubGlobal(
        "ResizeObserver",
        class {
          observe(target: Element) {
            observed.push(target);
          }
          unobserve() {
            return undefined;
          }
          disconnect() {
            return undefined;
          }
        }
      );
      vi.spyOn(Element.prototype, "scrollWidth", "get").mockImplementation(
        function (this: Element) {
          read.push(this);
          return 0;
        }
      );
      return {
        counts: () => ({
          observed: observed.filter(isScrollBox).length,
          read: read.filter(isScrollBox).length,
        }),
        reset: () => {
          observed.length = 0;
          read.length = 0;
        },
      };
    }

    afterEach(() => {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    });

    describe(`<DataTable> (${kit.name}) scroll box measuring`, () => {
      it("measures the scroll box on mount, not on a keystroke or a selection", () => {
        const watch = watchScrollBox();
        const adapter = createMemoryAdapter("");
        function Harness() {
          const source = useFrontendData<Row>({
            data: ROWS,
            urlAdapter: adapter,
            columns: COLUMNS,
            paginationMode: "paged",
          });
          return (
            <DataTable
              source={source}
              columns={COLUMNS}
              rowKey={rowKey}
              forceMobile={false}
              bulkActions={bulkActions}
            />
          );
        }
        render(<Harness />);
        expect(watch.counts().observed).toBeGreaterThan(0);
        expect(watch.counts().read).toBeGreaterThan(0);
        watch.reset();

        fireEvent.change(screen.getByLabelText("Search"), {
          target: { value: "a" },
        });
        fireEvent.click(screen.getAllByLabelText("Select row")[0]!);

        expect(screen.getByText("1 selected")).toBeInTheDocument();
        expect(watch.counts()).toEqual({ observed: 0, read: 0 });
      });

      it("keeps the table it observes for as long as the scroll box stays", () => {
        const WIDE: ColumnDef<Row>[] = [
          ...COLUMNS,
          { key: "id", header: "Id", accessor: (r) => r.id },
        ];
        const adapter = createMemoryAdapter("");
        function Harness() {
          const [wide, setWide] = useState(false);
          const [dense, setDense] = useState(false);
          const columns = wide ? WIDE : COLUMNS;
          const source = useFrontendData<Row>({
            data: ROWS,
            urlAdapter: adapter,
            columns,
            paginationMode: "paged",
          });
          return (
            <>
              <button type="button" onClick={() => setWide(true)}>
                Add a column
              </button>
              <button type="button" onClick={() => setDense(true)}>
                Make it dense
              </button>
              <DataTable
                source={source}
                columns={columns}
                rowKey={rowKey}
                forceMobile={false}
                density={dense ? "compact" : undefined}
                bulkActions={bulkActions}
              />
            </>
          );
        }
        render(<Harness />);
        const scrollBox = () =>
          document.querySelector('[data-adapttable-part="scroll-box"]');
        const box = scrollBox();
        const table = box?.querySelector("table");
        expect(table).toBeInstanceOf(HTMLTableElement);

        // The overflow observer follows the table it found when the box
        // mounted, so a box that stays must keep that same table.
        const steps = [
          () =>
            fireEvent.change(screen.getByLabelText("Search"), {
              target: { value: "a" },
            }),
          () => fireEvent.click(screen.getAllByLabelText("Select row")[0]!),
          () =>
            fireEvent.click(
              screen.getByRole("button", { name: "Add a column" })
            ),
          () =>
            fireEvent.click(
              screen.getByRole("button", { name: "Make it dense" })
            ),
        ];
        for (const step of steps) {
          step();
          if (scrollBox() === box) {
            expect(scrollBox()?.querySelector("table")).toBe(table);
          }
        }
        expect(screen.getByText("Id")).toBeInTheDocument();
      });
    });
  });
}
