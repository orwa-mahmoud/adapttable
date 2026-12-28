import {
  ADAPTTABLE_URL_ADAPTER,
  type AdaptTableFeature,
  type ColumnDef,
  createMemoryAdapter,
  type InfiniteQuerySignals,
  injectFrontendData,
  injectQuerySource,
  injectServerData,
  type PaginatedResponse,
  type TableQueryHandler,
  type TableSource,
} from "@adapttable/angular";
import { resetDevWarnings } from "@adapttable/core/binding";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component, computed, type Signal, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, vi } from "vitest";

import type { AngularKitUnderTest } from "../kit";

/**
 * The shared `dataTiers.test.ts` suite: behaviour every Angular kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function dataTiersTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const { filters, urlState } = kit.features;
  return collectConformanceTests(({ describe, it, afterEach }) => {
    /**
     * Every data tier through the each kit table: the host fetching each page,
     * a frontend table telling the host what changed, and a prebuilt source.
     */

    interface City {
      id: string;
      name: string;
    }

    const CITIES: City[] = Array.from({ length: 5 }, (_, index) => ({
      id: String(index + 1),
      name: `City ${String(index + 1)}`,
    }));

    const COLUMNS: ColumnDef<City>[] = [
      { key: "name", sortable: true, accessor: (row) => row.name },
    ];

    const part = (name: string) =>
      document.querySelector<HTMLElement>(kitSelector(name));
    const names = () =>
      [...document.querySelectorAll(kitSelector("row"))].map((row) =>
        row.textContent?.trim()
      );

    /** The page a fake server answers for a query. */

    /** A query that has already answered with every city. */
    function injectAnsweredQuery(): InfiniteQuerySignals<
      PaginatedResponse<City>
    > {
      return {
        data: signal({
          pages: [{ rows: CITIES.slice(0, 2), total: 5, page: 1, limit: 2 }],
          pageParams: [1],
        }),
        isLoading: signal(false),
        isFetching: signal(false),
        isFetchingNextPage: signal(false),
        hasNextPage: signal(true),
        error: signal(null),
        fetchNextPage: () => undefined,
        refetch: () => undefined,
      };
    }

    @Component({ template: `<button type="button">Open</button>` })
    class LinkCell {}

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [source]="source"
          [columns]="columns"
          [rowKey]="rowKey"
          [forceMobile]="false"
        />
      `,
    })
    class SourceHost {
      readonly source: Signal<TableSource<City>> = injectQuerySource<City>({
        urlSync: false,
        defaults: { limit: 2 },
        paginationMode: "paged",
        query: injectAnsweredQuery,
      });
      readonly columns = COLUMNS;
      readonly rowKey = (row: City) => row.id;
    }

    /** A server that sends its two pages one press of Load more at a time. */
    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [source]="source"
          [columns]="columns"
          [rowKey]="rowKey"
          [forceMobile]="false"
        />
      `,
    })
    class LoadMoreHost {
      readonly loading = signal(false);
      readonly loaded = signal(2);
      readonly source: Signal<TableSource<City>> = injectQuerySource<City>({
        urlSync: false,
        defaults: { limit: 2 },
        paginationMode: "infinite",
        query: () => ({
          data: computed(() => ({
            pages: [
              {
                rows: CITIES.slice(0, this.loaded()),
                total: 5,
                page: 1,
                limit: 2,
              },
            ],
            pageParams: [1],
          })),
          isLoading: signal(false),
          isFetching: this.loading,
          isFetchingNextPage: this.loading,
          hasNextPage: computed(() => this.loaded() < 5),
          error: signal(null),
          fetchNextPage: () => {
            this.loading.set(true);
          },
          refetch: () => undefined,
        }),
      });
      readonly columns: ColumnDef<City>[] = [
        ...COLUMNS,
        { key: "id", cell: LinkCell },
      ];
      readonly rowKey = (row: City) => row.id;
      /** The server answers with everything up to a row. */
      answer(upTo: number): void {
        this.loaded.set(upTo);
        this.loading.set(false);
      }
    }

    /**
     * Two independent live sources, the host's server source and the table's
     * own rows.
     */
    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [source]="source()"
          [data]="rows()"
          [onViewChange]="onViewChange()"
          [columns]="columns"
          [rowKey]="rowKey"
          [features]="address()"
          [forceMobile]="mobile()"
          paginationMode="paged"
          [defaults]="{ limit: 2 }"
        />
      `,
    })
    class ReplacingSourceHost {
      readonly columns = COLUMNS;
      readonly rowKey = (row: City) => row.id;
      readonly mobile = signal(false);
      readonly urlSync = signal(false);
      readonly address = computed(() =>
        this.urlSync() ? [urlState({ key: "table" })] : []
      );
      readonly firstRows = signal<readonly City[]>(CITIES);
      readonly secondRows = signal<readonly City[]>(citiesNamed("Replacement"));
      readonly first = injectFrontendData<City>({
        data: this.firstRows,
        columns: COLUMNS,
        getRowId: this.rowKey,
        urlSync: false,
        defaults: { limit: 2 },
        paginationMode: "paged",
      });
      readonly second = injectFrontendData<City>({
        data: this.secondRows,
        columns: COLUMNS,
        getRowId: this.rowKey,
        urlSync: false,
        defaults: { limit: 2 },
        paginationMode: "paged",
      });
      readonly firstPage = vi.fn((page: number) => this.first().setPage(page));
      readonly secondPage = vi.fn((page: number) =>
        this.second().setPage(page)
      );
      readonly firstSource = computed(() => ({
        ...this.first(),
        setPage: this.firstPage,
      }));
      readonly secondSource = computed(() => ({
        ...this.second(),
        setPage: this.secondPage,
      }));
      readonly source = signal<
        Signal<TableSource<City>> | TableSource<City> | undefined
      >(this.firstSource);
      readonly rows = signal<readonly City[] | undefined>(undefined);
      readonly notified = vi.fn<TableQueryHandler>();
      readonly onViewChange = signal<TableQueryHandler | undefined>(undefined);
      // The host owns the server source: it asks and writes the URL only
      // while it serves the table.
      readonly serving = signal(false);
      readonly serverRows = signal<readonly City[]>([]);
      readonly total = signal(CITIES.length);
      readonly fetched = vi.fn<TableQueryHandler>();
      readonly server = injectServerData<City>({
        rows: this.serverRows,
        total: this.total,
        urlSync: computed(() => this.serving() && this.urlSync()),
        urlKey: "table",
        forceMobile: this.mobile,
        paginationMode: "paged",
        defaults: { limit: 2 },
        onQueryChange: computed(() =>
          this.serving() ? this.fetched : undefined
        ),
      });
      /** Hand the table the server source. */
      serve(rows: readonly City[]): void {
        this.serving.set(true);
        this.serverRows.set(rows);
        this.rows.set(undefined);
        this.source.set(this.server);
      }
    }

    /** Keep the rows and query fixed while filter definitions are recomposed. */
    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [data]="rows"
          [columns]="columns"
          [rowKey]="rowKey"
          [forceMobile]="mobile()"
          [features]="features()"
          paginationMode="paged"
          [defaults]="{ limit: 10, extra: { id: '1' } }"
        />
      `,
    })
    class ReplacingFiltersHost {
      readonly rows = CITIES;
      readonly columns = COLUMNS;
      readonly rowKey = (row: City) => row.id;
      readonly mobile = signal(false);
      readonly features = signal<readonly AdaptTableFeature[]>([]);
    }

    function citiesNamed(prefix: string): City[] {
      return CITIES.map((city) => ({
        id: `${prefix}-${city.id}`,
        name: `${prefix} ${city.id}`,
      }));
    }

    const renderedNames = (mobile: boolean) =>
      mobile
        ? [...document.querySelectorAll(kitSelector("card-value"))].map(
            (cell) => cell.textContent?.trim()
          )
        : names();

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [source]="source"
          [columns]="columns"
          [rowKey]="rowKey"
          [forceMobile]="false"
        />
      `,
    })
    class CursorHost {
      readonly columns = COLUMNS;
      readonly rowKey = (row: City) => row.id;
      readonly rows = signal<readonly City[]>([]);
      readonly nextCursor = signal<string | null>(null);
      readonly total = signal(0);
      readonly sent: (string | undefined)[] = [];
      readonly source = injectServerData<City>({
        rows: this.rows,
        total: this.total,
        nextCursor: this.nextCursor,
        supports: { cursor: true },
        paginationMode: "paged",
        forceMobile: false,
        urlSync: false,
        defaults: { limit: 5 },
        onQueryChange: async ({ cursor }) => {
          this.sent.push(cursor);
          await Promise.resolve();
          this.rows.set(cursor === "t2" ? [CITIES[1]!] : [CITIES[0]!]);
          this.nextCursor.set(cursor === "t2" ? null : "t2");
        },
      });
    }

    /** A server table told its page size on the table, not on the source. */
    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [source]="source"
          [columns]="columns"
          [rowKey]="rowKey"
          [forceMobile]="false"
          [defaults]="defaults()"
          [features]="features"
        />
      `,
    })
    class ServerDefaultsHost {
      readonly defaults = signal<{ limit: number } | undefined>(undefined);
      readonly columns: ColumnDef<City>[] = [
        {
          key: "name",
          filter: { type: "select", options: "auto" },
          accessor: (row) => row.name,
        },
        { key: "id", filter: { type: "checklist", options: "auto" } },
      ];
      readonly rowKey = (row: City) => row.id;
      readonly features = [filters()];
      readonly source = injectServerData<City>({
        rows: signal(CITIES),
        total: CITIES.length,
        facets: { id: [{ value: "1", label: "1", count: 1 }] },
        urlSync: false,
        forceMobile: false,
        paginationMode: "paged",
        onQueryChange: () => undefined,
      });
    }

    async function mount<T>(host: new () => T, configure?: (host: T) => void) {
      const fixture = TestBed.createComponent(host);
      configure?.(fixture.componentInstance);
      document.body.append(fixture.nativeElement as HTMLElement);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      const settle = async () => {
        await fixture.whenStable();
        await Promise.resolve();
        await fixture.whenStable();
      };
      return { host: fixture.componentInstance, settle };
    }

    afterEach(() => {
      document.body.replaceChildren();
    });

    describe(`the ${kit.name} Angular table's data tiers`, () => {
      it("keeps the focus on Load more while rows load, then on the rows", async () => {
        const fixture = TestBed.createComponent(LoadMoreHost);
        document.body.append(fixture.nativeElement as HTMLElement);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        const host = fixture.componentInstance;
        const more = () => part("load-more-button") as HTMLButtonElement;
        const load = async (upTo: number) => {
          more().focus();
          more().click();
          await fixture.whenStable();
          expect(more().disabled).toBe(true);
          // What a browser does to a button that is disabled.
          const elsewhere = document.createElement("button");
          document.body.append(elsewhere);
          elsewhere.focus();
          elsewhere.remove();
          expect(document.activeElement).toBe(document.body);
          host.answer(upTo);
          await fixture.whenStable();
        };
        await load(4);
        expect(names()).toHaveLength(4);
        expect(document.activeElement).toBe(more());
        await load(5);
        expect(more()).toBeNull();
        expect(
          part("row")!.parentElement!.lastElementChild!.contains(
            document.activeElement
          )
        ).toBe(true);
      });

      it("says where a server table's defaults go", async () => {
        resetDevWarnings();
        const warn = vi
          .spyOn(console, "warn")
          .mockImplementation(() => undefined);
        const told = () =>
          warn.mock.calls.filter(([text]) =>
            String(text).includes(
              "Pass `defaults` to the call that makes the source"
            )
          );
        const { host, settle } = await mount(ServerDefaultsHost);
        expect(told()).toHaveLength(0);
        host.defaults.set({ limit: 2 });
        await settle();
        expect(told()).toHaveLength(1);
        expect(told()[0]![0]).toContain("limit");
      });

      it("says that a server table cannot derive a filter's choices", async () => {
        resetDevWarnings();
        const warn = vi
          .spyOn(console, "warn")
          .mockImplementation(() => undefined);
        await mount(ServerDefaultsHost);
        const said = warn.mock.calls.flat().join(" ");
        const uses = 'uses options: "auto" on a tier with no full dataset';
        expect(said).toContain(`filter "name" ${uses}`);
        // The server counted this one's choices.
        expect(said).not.toContain(`filter "id" ${uses}`);
      });

      it("pages a cursor source that has no count", async () => {
        const { host, settle } = await mount(CursorHost);
        const shows = (name: string) =>
          vi.waitFor(() => {
            expect(names()).toEqual([name]);
          });
        await shows("City 1");
        part("page-next")!.click();
        await shows("City 2");
        part("page-next")!.click();
        await settle();
        expect(host.sent).toEqual([undefined, "t2"]);
        part("page-prev")!.click();
        await shows("City 1");
      });

      it("offers the pages a cursor can open, and names them all", async () => {
        const { settle } = await mount(CursorHost, (host) => {
          host.total.set(137);
        });
        await vi.waitFor(() => {
          expect(names()).toEqual(["City 1"]);
        });
        await settle();
        const text = () =>
          part("footer")!.textContent.replaceAll(/\s+/g, " ").trim();
        expect(text()).toContain("Page 1 of 28");
        expect(text()).toMatch(/1\D+5 of 137/);
        const pages = () =>
          [
            ...part("footer")!.querySelectorAll(
              '[data-adapttable-part="page-number"]'
            ),
          ].map((page) => page.textContent.trim());
        expect(pages()).toEqual(["1", "2"]);
      });

      it("renders a prebuilt source it is handed", async () => {
        await mount(SourceHost);
        expect(names()).toEqual(["City 1", "City 2"]);
        expect(part("footer")?.textContent).toContain("5");
      });

      describe.each([
        { layout: "desktop rows", mobile: false },
        { layout: "mobile cards", mobile: true },
      ])("source replacement in $layout", ({ mobile }) => {
        it("replaces a live source with plain snapshots and routes paging to the current source", async () => {
          const { host, settle } = await mount(ReplacingSourceHost);
          host.mobile.set(mobile);
          await settle();
          expect(renderedNames(mobile)).toEqual(["City 1", "City 2"]);

          host.firstRows.set(citiesNamed("Original live"));
          await settle();
          expect(renderedNames(mobile)).toEqual([
            "Original live 1",
            "Original live 2",
          ]);

          host.source.set(host.secondSource());
          await settle();
          expect(renderedNames(mobile)).toEqual([
            "Replacement 1",
            "Replacement 2",
          ]);

          host.firstRows.set(citiesNamed("Detached"));
          host.first().setPage(2);
          await settle();
          expect(renderedNames(mobile)).toEqual([
            "Replacement 1",
            "Replacement 2",
          ]);
          expect(part("pager")?.textContent).toContain("Page 1 of 3");

          part("page-next")!.click();
          await settle();
          expect(host.secondPage).toHaveBeenCalledExactlyOnceWith(2);
          expect(host.firstPage).not.toHaveBeenCalled();
          // The host publishes the next snapshot when it passes a plain source.
          host.source.set(host.secondSource());
          await settle();
          expect(renderedNames(mobile)).toEqual([
            "Replacement 3",
            "Replacement 4",
          ]);
          expect(part("pager")?.textContent).toContain("Page 2 of 3");
        });

        it("follows a replacement source signal and detaches the previous signal", async () => {
          const { host, settle } = await mount(ReplacingSourceHost);
          host.mobile.set(mobile);
          host.source.set(host.secondSource);
          await settle();
          expect(renderedNames(mobile)).toEqual([
            "Replacement 1",
            "Replacement 2",
          ]);

          host.secondRows.set(citiesNamed("Replacement live"));
          await settle();
          expect(renderedNames(mobile)).toEqual([
            "Replacement live 1",
            "Replacement live 2",
          ]);
          part("page-next")!.click();
          await settle();
          expect(host.secondPage).toHaveBeenCalledExactlyOnceWith(2);
          expect(host.firstPage).not.toHaveBeenCalled();
          expect(renderedNames(mobile)).toEqual([
            "Replacement live 3",
            "Replacement live 4",
          ]);

          host.firstRows.set(citiesNamed("Detached"));
          host.first().setPage(3);
          await settle();
          expect(renderedNames(mobile)).toEqual([
            "Replacement live 3",
            "Replacement live 4",
          ]);
          expect(part("pager")?.textContent).toContain("Page 2 of 3");
        });

        it("falls back to live rows, turns to a server source, then accepts a source again", async () => {
          const { host, settle } = await mount(ReplacingSourceHost);
          host.mobile.set(mobile);
          host.source.set(undefined);
          host.rows.set(citiesNamed("Fallback"));
          host.onViewChange.set(host.notified);
          await settle();
          expect(renderedNames(mobile)).toEqual(["Fallback 1", "Fallback 2"]);
          expect(host.notified).not.toHaveBeenCalled();

          part("page-next")!.click();
          await settle();
          expect(renderedNames(mobile)).toEqual(["Fallback 3", "Fallback 4"]);
          expect(host.notified).toHaveBeenCalledTimes(1);
          expect(host.notified.mock.calls[0]![0]).toMatchObject({ page: 2 });
          expect(host.firstPage).not.toHaveBeenCalled();
          expect(host.secondPage).not.toHaveBeenCalled();

          host.rows.set(citiesNamed("Fallback live"));
          host.firstRows.set(citiesNamed("Detached"));
          await settle();
          expect(renderedNames(mobile)).toEqual([
            "Fallback live 3",
            "Fallback live 4",
          ]);
          expect(host.notified).toHaveBeenCalledTimes(1);
          expect(host.fetched).not.toHaveBeenCalled();

          // The server source keeps its own view state: it starts on page 1.
          host.serve(citiesNamed("Server").slice(0, 2));
          await settle();
          expect(renderedNames(mobile)).toEqual(["Server 1", "Server 2"]);
          expect(host.fetched).toHaveBeenCalledTimes(1);
          expect(host.fetched.mock.calls[0]![0]).toMatchObject({ page: 1 });
          part("page-next")!.click();
          await settle();
          expect(host.fetched).toHaveBeenCalledTimes(2);
          expect(host.fetched.mock.calls[1]![0]).toMatchObject({ page: 2 });
          expect(renderedNames(mobile)).toEqual(["Server 1", "Server 2"]);
          host.serverRows.set(citiesNamed("Server").slice(2, 4));
          await settle();
          expect(renderedNames(mobile)).toEqual(["Server 3", "Server 4"]);
          expect(host.notified).toHaveBeenCalledTimes(1);

          host.serving.set(false);
          host.source.set(host.secondSource);
          await settle();
          expect(renderedNames(mobile)).toEqual([
            "Replacement 1",
            "Replacement 2",
          ]);
          part("page-next")!.click();
          await settle();
          expect(renderedNames(mobile)).toEqual([
            "Replacement 3",
            "Replacement 4",
          ]);
          expect(host.secondPage).toHaveBeenCalledExactlyOnceWith(2);
          expect(host.fetched).toHaveBeenCalledTimes(2);
          expect(host.notified).toHaveBeenCalledTimes(1);
        });

        it("moves URL ownership to the serving tier across a server source and back", async () => {
          const adapter = createMemoryAdapter("table.page=2&other=kept");
          TestBed.configureTestingModule({
            providers: [{ provide: ADAPTTABLE_URL_ADAPTER, useValue: adapter }],
          });
          const { host, settle } = await mount(ReplacingSourceHost, (value) => {
            value.mobile.set(mobile);
            value.urlSync.set(true);
          });
          const page = () =>
            new URLSearchParams(adapter.getSearch()).get("table.page");
          expect(renderedNames(mobile)).toEqual(["City 1", "City 2"]);
          expect(page()).toBe("2");

          host.source.set(undefined);
          host.rows.set(citiesNamed("Fallback"));
          host.onViewChange.set(host.notified);
          await settle();
          expect(renderedNames(mobile)).toEqual(["Fallback 3", "Fallback 4"]);
          expect(part("pager")?.textContent).toContain("Page 2 of 3");

          part("page-next")!.click();
          await settle();
          expect(renderedNames(mobile)).toEqual(["Fallback 5"]);
          expect(page()).toBe("3");
          expect(host.notified.mock.calls.at(-1)![0]).toMatchObject({
            page: 3,
          });
          // The idle server source must not clamp the active frontend's URL.
          host.total.set(1);
          await settle();
          expect(page()).toBe("3");
          expect(renderedNames(mobile)).toEqual(["Fallback 5"]);
          expect(host.fetched).not.toHaveBeenCalled();

          // The server source reads the page the URL holds.
          host.total.set(CITIES.length);
          host.serve(citiesNamed("Server").slice(4));
          await settle();
          expect(renderedNames(mobile)).toEqual(["Server 5"]);
          expect(page()).toBe("3");
          expect(host.fetched).toHaveBeenCalledTimes(1);
          expect(host.fetched.mock.calls[0]![0]).toMatchObject({ page: 3 });
          part("page-prev")!.click();
          await settle();
          expect(page()).toBe("2");
          expect(host.fetched).toHaveBeenCalledTimes(2);
          expect(host.fetched.mock.calls[1]![0]).toMatchObject({ page: 2 });
          host.serverRows.set(citiesNamed("Server").slice(2, 4));
          await settle();
          expect(renderedNames(mobile)).toEqual(["Server 3", "Server 4"]);

          host.serving.set(false);
          host.total.set(1);
          host.source.set(undefined);
          host.rows.set(citiesNamed("Fallback"));
          await settle();
          expect(renderedNames(mobile)).toEqual(["Fallback 3", "Fallback 4"]);
          expect(page()).toBe("2");
          expect(new URLSearchParams(adapter.getSearch()).get("other")).toBe(
            "kept"
          );
          expect(host.firstPage).not.toHaveBeenCalled();
          expect(host.secondPage).not.toHaveBeenCalled();

          adapter.setSearch("table.page=1&other=kept");
          await settle();
          expect(renderedNames(mobile)).toEqual(["Fallback 1", "Fallback 2"]);
          expect(part("pager")?.textContent).toContain("Page 1 of 3");
        });
      });

      describe.each([
        { layout: "desktop rows", mobile: false },
        { layout: "mobile cards", mobile: true },
      ])("live filter definitions in $layout", ({ mobile }) => {
        it("adds, changes, and removes predicates while preserving rows and filter state", async () => {
          const { host, settle } = await mount(
            ReplacingFiltersHost,
            (value) => {
              value.mobile.set(mobile);
            }
          );
          const all = CITIES.map((city) => city.name);
          const getValue = vi.fn((row: City) => row.id);
          const original = filters<City>([
            { key: "id", type: "text", getValue },
          ]);
          expect(renderedNames(mobile)).toEqual(all);
          expect(part("filters-button")).toBeNull();

          host.features.set([original]);
          await settle();
          expect(part("filters-button")).not.toBeNull();
          expect(renderedNames(mobile)).toEqual(["City 1"]);
          getValue.mockClear();
          host.features.set([
            original,
            {
              id: "unrelated-panel",
              setup: (live) => live.registerPanel({ key: "details" }),
            },
          ]);
          await settle();
          expect(renderedNames(mobile)).toEqual(["City 1"]);
          expect(getValue).not.toHaveBeenCalled();

          host.features.set([
            filters<City>([
              {
                key: "id",
                type: "text",
                getValue: (row) => String(Number(row.id) % 2),
              },
            ]),
          ]);
          await settle();
          expect(renderedNames(mobile)).toEqual(["City 1", "City 3", "City 5"]);

          host.features.set([]);
          await settle();
          expect(part("filters-button")).toBeNull();
          expect(renderedNames(mobile)).toEqual(all);

          host.features.set([original]);
          await settle();
          expect(renderedNames(mobile)).toEqual(["City 1"]);
          expect(host.rows).toBe(CITIES);
        });
      });
    });
  });
}
