import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef } from "@adapttable/react";
import { fireEvent, screen } from "@testing-library/react";
import { createPortal } from "react-dom";
import { expect, vi } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `popupEvents.test.tsx` suite: React passes the events of what a
 * portal draws on to the header, row or card it was rendered in, and those
 * leave them to the popup.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function popupEventsTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  const { filters, headerFilters, multiSort } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    interface Row {
      id: string;
      name: string;
    }
    const ROWS: Row[] = [{ id: "1", name: "Ada" }];
    const part = (name: string) =>
      document.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);

    describe(`events of a popup (${kit.name})`, () => {
      it.each<[string, boolean]>([
        ["row", false],
        ["card", true],
      ])("does not open the %s it was drawn in", (_name, forceMobile) => {
        const onRowClick = vi.fn();
        const columns: ColumnDef<Row>[] = [
          {
            key: "name",
            header: "Name",
            accessor: (row) => (
              <>
                <span>{row.name}</span>
                {createPortal(
                  <div role="dialog" aria-label="Details">
                    <p>About this person</p>
                  </div>,
                  document.body
                )}
              </>
            ),
          },
        ];
        render(
          <DataTable<Row>
            data={ROWS}
            columns={columns}
            rowKey={(row) => row.id}
            urlSync={false}
            forceMobile={forceMobile}
            onRowClick={onRowClick}
          />
        );
        fireEvent.click(screen.getByText("About this person"));
        expect(onRowClick).not.toHaveBeenCalled();
        fireEvent.click(screen.getByText("Ada"));
        expect(onRowClick).toHaveBeenCalledTimes(1);
      });

      it("does not sort the column its header filter opened from", async () => {
        render(
          <DataTable<Row>
            data={ROWS}
            columns={[{ key: "name", header: "Name", sortable: true }]}
            rowKey={(row) => row.id}
            urlSync={false}
            forceMobile={false}
            features={[
              filters([
                {
                  key: "name",
                  type: "text",
                  label: "Name",
                  placeholder: "Part of a name",
                },
              ]),
              headerFilters(),
              multiSort(),
            ]}
          />
        );
        const header = part("header-cell")!;
        const trigger = part("filter-header-trigger")!;
        const sorted = header.getAttribute("aria-sort");
        fireEvent.click(trigger.querySelector("summary") ?? trigger);
        const field = await screen.findByPlaceholderText("Part of a name");
        fireEvent.click(field);
        fireEvent.click(field, { shiftKey: true });
        fireEvent.keyDown(field, { key: "Enter" });
        fireEvent.keyDown(field, { key: "Enter", shiftKey: true });
        expect(header.getAttribute("aria-sort")).toBe(sorted);
      });
    });
  });
}
