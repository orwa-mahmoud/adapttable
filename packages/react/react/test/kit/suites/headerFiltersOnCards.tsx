import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef } from "@adapttable/react";
import { type FilterDef } from "@adapttable/react/adapter";
import { fireEvent, waitFor } from "@testing-library/react";
import { expect } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `headerFiltersOnCards.test.tsx` suite: where the filter fields
 * are when `headerFilters()` is composed, in every React kit.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function headerFiltersOnCardsTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  const { filters, headerFilters } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    interface Row {
      id: string;
      name: string;
    }
    const ROWS: Row[] = [
      { id: "1", name: "Ada" },
      { id: "2", name: "Bea" },
    ];
    const COLUMNS: ColumnDef<Row>[] = [{ key: "name", header: "Name" }];
    const DEFS: FilterDef<Row>[] = [
      { key: "name", type: "text", label: "Name" },
    ];

    function People({
      cards,
      fields,
    }: Readonly<{ cards: boolean; fields?: boolean }>) {
      return (
        <DataTable<Row>
          data={ROWS}
          columns={COLUMNS}
          rowKey={(row) => row.id}
          urlSync={false}
          forceMobile={cards}
          features={[filters<Row>(DEFS, { fields }), headerFilters()]}
        />
      );
    }
    const parts = (name: string) =>
      document.querySelectorAll<HTMLElement>(
        `[data-adapttable-part="${name}"]`
      );
    // The panel's own: a kit may keep a header cell's closed field in the page.
    const panelFields = () =>
      document.querySelectorAll(
        '[data-adapttable-part="filters-form"] [data-adapttable-part="filter-field"]'
      );
    const openPanel = async () => {
      fireEvent.click(parts("filters-button")[0]!);
      await waitFor(() => {
        expect(parts("filters-form")).toHaveLength(1);
      });
    };

    describe(`header filters and the filter panel (${kit.name})`, () => {
      it("follows the table between cards and rows", async () => {
        const view = render(<People cards />);
        await openPanel();
        expect(panelFields()).toHaveLength(1);

        view.rerender(<People cards={false} />);
        await waitFor(() => {
          expect(panelFields()).toHaveLength(0);
        });

        view.rerender(<People cards />);
        await waitFor(() => {
          expect(panelFields()).toHaveLength(1);
        });
      });

      it("keeps the fields beside the header cells when they are asked for", async () => {
        render(<People cards={false} fields />);
        await openPanel();
        expect(panelFields()).toHaveLength(1);
      });
    });
  });
}
