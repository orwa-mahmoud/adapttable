import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef } from "@adapttable/react";
import { type FilterDef } from "@adapttable/react/adapter";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `headerFilterTwoTables.test.tsx` suite: an open header filter
 * while the reader presses elsewhere on a page with two tables.
 *
 * For a kit whose filter button says `aria-expanded`.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function headerFilterTwoTablesTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  const { filters, headerFilters } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    interface Row {
      id: string;
      name: string;
    }
    const ROWS: Row[] = [{ id: "1", name: "Ada" }];
    const COLUMNS: ColumnDef<Row>[] = [
      { key: "name", header: "Name", sortable: true },
    ];
    const HINT = "Type a name";
    const DEFS: FilterDef<Row>[] = [
      { key: "name", type: "text", label: "Name", placeholder: HINT },
    ];

    const table = (name: string) => (
      <div data-testid={name}>
        <DataTable<Row>
          data={ROWS}
          columns={COLUMNS}
          rowKey={(row) => row.id}
          urlSync={false}
          forceMobile={false}
          // A box of its own, where Ant Design draws each heading twice.
          maxHeight={300}
          features={[filters<Row>(DEFS), headerFilters()]}
        />
      </div>
    );
    const funnel = (name: string) =>
      screen
        .getByTestId(name)
        .querySelector<HTMLElement>(
          '[data-adapttable-part="filter-header-trigger"]'
        )!;
    /** A pointer's press: down, the focus it brings, and the click. */
    const press = (element: HTMLElement) => {
      fireEvent.mouseDown(element);
      act(() => element.focus());
      fireEvent.mouseUp(element);
      fireEvent.click(element);
    };
    const isOpen = (name: string) =>
      funnel(name).getAttribute("aria-expanded") === "true";
    /** Both tables and a field of the page, with the first filter open. */
    const mount = async () => {
      render(
        <>
          {table("first")}
          {table("second")}
          <input aria-label="elsewhere" />
        </>
      );
      press(funnel("first"));
      await screen.findAllByPlaceholderText(HINT);
      expect(isOpen("first")).toBe(true);
    };

    describe(`an open header filter beside another table (${kit.name})`, () => {
      it("stays open for a press in its own field", async () => {
        await mount();
        for (const field of screen.getAllByPlaceholderText(HINT)) press(field);
        expect(isOpen("first")).toBe(true);
      });

      it("closes on a press on the other table's button, which opens its own", async () => {
        await mount();
        press(funnel("second"));
        await waitFor(() => {
          expect(isOpen("second")).toBe(true);
        });
        expect(isOpen("first")).toBe(false);
        expect(screen.getByTestId("first")).not.toContainElement(
          document.activeElement as HTMLElement
        );
      });

      it("closes on a press on the page, which keeps the focus", async () => {
        await mount();
        const elsewhere = screen.getByLabelText("elsewhere");
        press(elsewhere);
        await waitFor(() => {
          expect(isOpen("first")).toBe(false);
        });
        expect(elsewhere).toHaveFocus();
      });
    });
  });
}
