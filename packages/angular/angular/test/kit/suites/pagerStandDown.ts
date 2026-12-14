import type { ColumnDef } from "@adapttable/angular";
import {
  injectPagination,
  injectTableLink,
} from "@adapttable/angular/features";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component, input } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect } from "vitest";

import { type AngularKitUnderTest } from "../kit";

/**
 * A paged table with `[pager]="false"` draws no pager of its own and keeps
 * paging; the kit's `AdaptPaginationFooter`, fed by `injectPagination`, pages
 * it.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function pagerStandDownTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable } = kit;
  const footer = kit.components?.AdaptPaginationFooter;
  return collectConformanceTests(({ describe, it }) => {
    interface Row {
      id: string;
      name: string;
    }
    const ROWS: Row[] = Array.from({ length: 25 }, (_, i) => ({
      id: String(i),
      name: `Name ${String(i)}`,
    }));
    const COLUMNS: ColumnDef<Row>[] = [
      { key: "name", header: "Name", accessor: (row) => row.name },
    ];
    const names = () =>
      [...document.querySelectorAll("tbody tr td")].map((cell) =>
        cell.textContent?.trim()
      );
    /** The table's own pager, outside the page's pager region. */
    const tableFooters = () =>
      [...document.querySelectorAll('[data-adapttable-part="footer"]')].filter(
        (footer) => footer.closest('[data-testid="host-pager"]') === null
      );

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [data]="rows"
          [columns]="columns"
          [rowKey]="rowKey"
          paginationMode="paged"
          [pager]="pager()"
          [forceMobile]="false"
          [urlSync]="false"
          [defaults]="{ page: 2, limit: 10 }"
        />
      `,
    })
    class TableHost {
      readonly rows = ROWS;
      readonly columns = COLUMNS;
      readonly rowKey = (row: Row) => row.id;
      readonly pager = input(true);
    }

    async function mount<T>(type: new () => T) {
      const fixture = TestBed.createComponent(type);
      document.body.append(fixture.nativeElement as HTMLElement);
      fixture.detectChanges();
      await fixture.whenStable();
      return fixture;
    }

    describe(`the pager left out (${kit.name})`, () => {
      it("draws no pager and still pages the source", async () => {
        const fixture = TestBed.createComponent(TableHost);
        fixture.componentRef.setInput("pager", false);
        document.body.append(fixture.nativeElement as HTMLElement);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(tableFooters()).toHaveLength(0);
        expect(names()[0]).toBe("Name 10");
        fixture.destroy();
      });

      it("draws the built-in pager by default", async () => {
        const fixture = await mount(TableHost);
        expect(tableFooters()).toHaveLength(1);
        fixture.destroy();
      });

      it("pages through the kit's own pager, fed by injectPagination", async () => {
        if (footer === undefined)
          throw new Error(`${kit.name} lists no AdaptPaginationFooter`);
        @Component({
          imports: [AdaptDataTable, footer],
          template: `
            <adapt-data-table
              [data]="rows"
              [columns]="columns"
              [rowKey]="rowKey"
              paginationMode="paged"
              [pager]="false"
              [forceMobile]="false"
              [urlSync]="false"
              [defaults]="{ limit: 10 }"
              [features]="features"
            />
            <div data-testid="host-pager">
              <adapt-pagination-footer [pagination]="pagination.control()" />
            </div>
          `,
        })
        class PagerHost {
          readonly rows = ROWS;
          readonly columns = COLUMNS;
          readonly rowKey = (row: Row) => row.id;
          readonly link = injectTableLink<Row>();
          readonly pagination = injectPagination(this.link);
          readonly features = [this.link.feature];
        }
        const fixture = await mount(PagerHost);
        expect(tableFooters()).toHaveLength(0);
        expect(names()[0]).toBe("Name 0");
        // A button, or a kit's anchor with the button role.
        const next = [
          ...document.querySelectorAll<HTMLElement>(
            '[data-testid="host-pager"] button, [data-testid="host-pager"] [role="button"]'
          ),
        ].find((button) =>
          /next page/i.test(button.getAttribute("aria-label") ?? "")
        );
        expect(next).toBeDefined();
        next?.click();
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
        expect(names()[0]).toBe("Name 10");
        fixture.destroy();
      });
    });
  });
}
