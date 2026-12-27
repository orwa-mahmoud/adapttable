import {
  ADAPTTABLE_URL_ADAPTER,
  type ColumnDef,
  createMemoryAdapter,
  injectServerData,
  type PaginationMode,
  provideAdaptTableFeatures,
} from "@adapttable/angular";
import {
  injectPagination,
  injectTableLink,
} from "@adapttable/angular/features";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component, computed, input, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, vi } from "vitest";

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
  const { urlState } = kit.features;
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

    /** The pages the host was asked for. */
    const sent: number[] = [];
    /** What the next host gives its source; no mode of its own by default. */
    let own: { paginationMode?: PaginationMode } = {};

    /** A table over a server source of the same rows, ten a page. */
    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [source]="source()"
          [columns]="columns"
          [rowKey]="rowKey"
          [paginationMode]="mode()"
          [forceMobile]="false"
        />
      `,
    })
    class ServedHost {
      readonly columns = COLUMNS;
      readonly rowKey = (row: Row) => row.id;
      readonly mode = input<PaginationMode>();
      readonly page = signal(1);
      readonly source = injectServerData<Row>({
        rows: computed(() =>
          ROWS.slice((this.page() - 1) * 10, this.page() * 10)
        ),
        total: ROWS.length,
        defaults: { limit: 10 },
        ...own,
        forceMobile: false,
        onQueryChange: (query) => {
          sent.push(query.page);
          this.page.set(query.page);
        },
      });
    }

    function serve(
      search: string,
      mode?: PaginationMode,
      ofSource: typeof own = {}
    ) {
      sent.length = 0;
      own = ofSource;
      TestBed.configureTestingModule({
        providers: [
          {
            provide: ADAPTTABLE_URL_ADAPTER,
            useValue: createMemoryAdapter(search),
          },
          provideAdaptTableFeatures(urlState()),
        ],
      });
      const fixture = TestBed.createComponent(ServedHost);
      fixture.componentRef.setInput("mode", mode);
      document.body.append(fixture.nativeElement as HTMLElement);
      fixture.detectChanges();
      return fixture;
    }

    const loadMore = () =>
      [...document.querySelectorAll<HTMLElement>("button")].find((button) =>
        /load more/i.test(button.textContent ?? "")
      );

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

      it("pages a server source in the table's own mode", async () => {
        const fixture = serve("", "infinite");
        await vi.waitFor(() => {
          fixture.detectChanges();
          expect(loadMore()).toBeDefined();
        });
        expect(tableFooters()).toHaveLength(0);
        loadMore()?.click();
        await vi.waitFor(() => {
          fixture.detectChanges();
          expect(names()).toContain("Name 10");
        });
        expect(names()).toContain("Name 0");
        fixture.destroy();
      });

      it("leaves a server source the mode it was given", async () => {
        const fixture = serve("", "infinite", { paginationMode: "paged" });
        await vi.waitFor(() => {
          fixture.detectChanges();
          expect(names()[0]).toBe("Name 0");
        });
        expect(tableFooters()).toHaveLength(1);
        expect(loadMore()).toBeUndefined();
        fixture.destroy();
      });

      it("starts load-more over a server source from the first page", async () => {
        const asked = serve("page=3", "infinite");
        await vi.waitFor(() => {
          asked.detectChanges();
          expect(names()[0]).toBe("Name 0");
        });
        expect(sent).toEqual([1]);
        asked.destroy();
      });

      it("goes back to the first page when pages turn into load-more", async () => {
        const fixture = serve("page=3");
        await vi.waitFor(() => {
          fixture.detectChanges();
          expect(names()[0]).toBe("Name 20");
        });
        fixture.componentRef.setInput("mode", "infinite");
        await vi.waitFor(() => {
          fixture.detectChanges();
          expect(names()[0]).toBe("Name 0");
        });
        expect(sent).toEqual([3, 1]);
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
