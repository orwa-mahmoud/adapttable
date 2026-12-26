import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef, createMemoryAdapter } from "@adapttable/react";
import { usePagination, useTableLink } from "@adapttable/react/features";
import { act, screen, within } from "@testing-library/react";
import { expect } from "vitest";

import { kitComponent, type ReactKitUnderTest } from "../kit";

/**
 * A paged table with `pager={false}` draws no pager of its own and keeps
 * paging; the kit's `PaginationFooter`, fed by `usePagination`, pages it.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function pagerStandDownTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  return collectConformanceTests(({ describe, it }) => {
    interface Row {
      id: string;
      name: string;
    }
    const ROWS: Row[] = Array.from({ length: 25 }, (_, i) => ({
      id: String(i),
      name: `Name ${String(i)}`,
    }));
    const columns: ColumnDef<Row>[] = [
      { key: "name", header: "Name", accessor: (r) => r.name },
    ];
    const names = () =>
      [...document.querySelectorAll("tbody tr td")].map((cell) =>
        cell.textContent?.trim()
      );
    /** The table's own pager sits in the binding's footer region. */
    const tableFooters = () =>
      document.querySelectorAll('[data-adapttable-part="footer"]');

    describe(`the pager left out (${kit.name})`, () => {
      it("draws no pager and still pages the source", () => {
        render(
          <DataTable
            data={ROWS}
            columns={columns}
            rowKey={(r) => r.id}
            paginationMode="paged"
            pager={false}
            urlAdapter={createMemoryAdapter("limit=10&page=2")}
            forceMobile={false}
          />
        );
        expect(tableFooters()).toHaveLength(0);
        expect(names()[0]).toBe("Name 10");
      });

      it("draws the built-in pager by default", () => {
        render(
          <DataTable
            data={ROWS}
            columns={columns}
            rowKey={(r) => r.id}
            paginationMode="paged"
            urlAdapter={createMemoryAdapter("limit=10")}
            forceMobile={false}
          />
        );
        expect(tableFooters()).toHaveLength(1);
      });

      it("pages through the kit's own pager, fed by usePagination", () => {
        const PaginationFooter = kitComponent(kit, "PaginationFooter");
        // The adapter holds the page, so the host makes it once.
        const urlAdapter = createMemoryAdapter("limit=10");
        function Host() {
          const link = useTableLink<Row>();
          const pagination = usePagination(link);
          return (
            <>
              <DataTable
                data={ROWS}
                columns={columns}
                rowKey={(r) => r.id}
                paginationMode="paged"
                pager={false}
                urlAdapter={urlAdapter}
                forceMobile={false}
                features={[link.feature]}
              />
              <div data-testid="host-pager">
                <PaginationFooter {...pagination} />
              </div>
            </>
          );
        }
        render(<Host />);
        expect(tableFooters()).toHaveLength(0);
        expect(names()[0]).toBe("Name 0");
        const next = within(screen.getByTestId("host-pager")).getByRole(
          "button",
          { name: /next page/i }
        );
        act(() => {
          next.click();
        });
        expect(names()[0]).toBe("Name 10");
      });
    });
  });
}
