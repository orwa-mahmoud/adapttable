import { existsSync, readFileSync } from "node:fs";

import {
  type ColumnDef,
  injectServerData,
  type TableLabels,
  type TableQuery,
} from "@adapttable/angular";
import { resolveLabels } from "@adapttable/angular/adapter";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, vi } from "vitest";

import { type AngularKitUnderTest, kitComponent } from "../kit";

/**
 * The shared `statusChrome.test.ts` suite: behaviour every Angular kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function statusChromeTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const { cards } = kit.features;
  const AdaptTableSkeleton = kitComponent(kit, "AdaptTableSkeleton");
  return collectConformanceTests(({ describe, it, afterEach }) => {
    /**
     * First-load skeleton, a failed load, a background refresh, the footer slot
     * and a panel beside the body.
     */

    interface City {
      id: string;
      name: string;
      region: string;
    }

    const CITIES: City[] = [
      { id: "1", name: "Amman", region: "Central" },
      { id: "2", name: "Aqaba", region: "South" },
    ];

    const COLUMNS: ColumnDef<City>[] = [
      { key: "name", header: "Name", accessor: (row) => row.name },
      { key: "region", header: "Region", accessor: (row) => row.region },
      { key: "id", header: "Id", accessor: (row) => row.id },
    ];

    const part = (name: string) =>
      document.querySelector<HTMLElement>(kitSelector(name));
    const all = (name: string) => [
      ...document.querySelectorAll<HTMLElement>(kitSelector(name)),
    ];

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [source]="source"
          [columns]="columns"
          [rowKey]="rowKey"
          [forceMobile]="mobile()"
          [defaults]="{ limit: 2 }"
          [skeletonRows]="skeletonRows()"
          [sidePanelSide]="side()"
        >
          @if (footer()) {
            <ng-template #tableFooter><p>Under the table</p></ng-template>
          }
          @if (panel()) {
            <ng-template #sidePanel><aside>Notes</aside></ng-template>
          }
        </adapt-data-table>
      `,
    })
    class Host {
      readonly rows = signal<readonly City[]>([]);
      readonly total = signal(0);
      readonly loading = signal(true);
      readonly error = signal<Error | null>(null);
      readonly mobile = signal(false);
      readonly skeletonRows = signal<number | undefined>(undefined);
      readonly footer = signal(false);
      readonly panel = signal(false);
      readonly side = signal<"start" | "end">("end");
      readonly columns = COLUMNS;
      readonly rowKey = (row: City) => row.id;
      readonly asked: TableQuery[] = [];
      readonly source = injectServerData<City>({
        rows: this.rows,
        total: this.total,
        loading: this.loading,
        error: this.error,
        urlSync: false,
        forceMobile: this.mobile,
        defaults: { limit: 2 },
        onQueryChange: (query) => {
          this.asked.push(query);
        },
      });
    }

    async function mount() {
      const fixture = TestBed.createComponent(Host);
      document.body.append(fixture.nativeElement as HTMLElement);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      return fixture;
    }

    afterEach(() => {
      document.body.replaceChildren();
    });

    /** The stylesheet the kit ships beside its components, on the page. */
    function kitSheet(): HTMLStyleElement {
      const sheet = document.createElement("style");
      sheet.textContent = ["styles.css", "src/dataTable.css"]
        .filter((file) => existsSync(file))
        .map((file) => readFileSync(file, "utf8"))
        .join("\n");
      document.head.append(sheet);
      return sheet;
    }

    describe("loading, error and status chrome", () => {
      it("pads a loading table's body cells like its header cells", async () => {
        await mount();
        // jsdom ranks its own cell padding above a rule with no specificity,
        // so the test asks which of the kit's loading rules pad the cell.
        const padding = (cell: HTMLElement) =>
          [...document.styleSheets]
            .flatMap((sheet) => [...sheet.cssRules])
            .filter(
              (rule): rule is CSSStyleRule =>
                rule instanceof CSSStyleRule &&
                rule.style.padding !== "" &&
                rule.selectorText.includes("loading-") &&
                cell.matches(rule.selectorText)
            )
            .map((rule) => rule.style.padding);
        const [header] = all("loading-header-cell");
        const body = all("loading-cell");
        expect(body.length).toBeGreaterThan(0);
        for (const cell of body) {
          expect(padding(cell)).toEqual(padding(header!));
        }
      });

      it("omits the retry when the rows cannot be fetched again", async () => {
        @Component({
          imports: [AdaptDataTable],
          template: `
            <adapt-data-table
              [data]="rows"
              [error]="error"
              [columns]="columns"
              [rowKey]="rowKey"
              [forceMobile]="false"
            />
          `,
        })
        class StaticHost {
          readonly rows = CITIES;
          readonly error = new Error("stuck");
          readonly columns = COLUMNS;
          readonly rowKey = (row: City) => row.id;
        }

        const fixture = TestBed.createComponent(StaticHost);
        document.body.append(fixture.nativeElement as HTMLElement);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        expect(part("error")).not.toBeNull();
        expect(part("retry-button")).toBeNull();
      });

      it("keeps the retry clear of the server's message", async () => {
        const sheet = kitSheet();
        try {
          const fixture = await mount();
          fixture.componentInstance.loading.set(false);
          fixture.componentInstance.error.set(
            new Error("The server answered 500")
          );
          await fixture.whenStable();
          const retry = part("retry-button")!;
          const message = retry.previousElementSibling;
          // A library's alert may hold its action in a column of its own.
          if (message === null) {
            expect(retry.parentElement?.textContent).not.toContain("500");
            return;
          }
          expect(message.textContent).toContain("The server answered 500");
          const box = getComputedStyle(message.parentElement!);
          // A box that spaces its lines, or a paragraph with its own margins.
          if (/^(flex|grid)$/.test(box.display))
            expect(parseFloat(box.gap)).toBeGreaterThan(0);
          else expect(message.localName).toBe("p");
        } finally {
          sheet.remove();
        }
      });

      // An unstyled table takes its spacing from the app.
      if (kit.name !== "angular-unstyled")
        it("keeps Load more clear of the last card", async () => {
          const sheet = kitSheet();
          try {
            const fixture = await mount();
            const host = fixture.componentInstance;
            host.mobile.set(true);
            host.loading.set(false);
            host.rows.set(CITIES);
            host.total.set(CITIES.length + 5);
            await fixture.whenStable();
            const { paddingBlock, paddingTop } = getComputedStyle(
              part("load-more")!
            );
            expect(parseFloat(paddingBlock || paddingTop)).toBeGreaterThan(0);
          } finally {
            sheet.remove();
          }
        });

      it("holds the retry back while one is on its way", async () => {
        const fixture = await mount();
        const host = fixture.componentInstance;
        const retry = () =>
          document.querySelector<HTMLButtonElement>(
            '[data-adapttable-part="retry-button"]'
          );
        host.loading.set(false);
        host.error.set(new Error("offline"));
        await fixture.whenStable();
        expect(retry()?.disabled).toBe(false);
        host.loading.set(true);
        await fixture.whenStable();
        expect(retry()?.disabled).toBe(true);
      });

      describe.each([
        ["row", false],
        ["card", true],
      ] as const)(
        "an infinite list whose next page fails (%s)",
        (name, phone) => {
          /** What stands on the page, top to bottom. */
          const order = (above: Element, below: Element) =>
            Boolean(
              above.compareDocumentPosition(below) &
              Node.DOCUMENT_POSITION_FOLLOWING
            );

          @Component({
            imports: [AdaptDataTable],
            template: `
              <adapt-data-table
                [source]="source"
                [columns]="columns"
                [rowKey]="rowKey"
                [forceMobile]="phone"
                [features]="features"
              >
                @if (own()) {
                  <ng-template #error let-error>
                    <p id="own-error">{{ error.message }}</p>
                  </ng-template>
                }
              </adapt-data-table>
            `,
          })
          class ListHost {
            readonly columns = COLUMNS;
            readonly features = [cards()];
            readonly rowKey = (row: City) => row.id;
            readonly phone = phone;
            readonly own = signal(false);
            readonly error = signal<Error | null>(null);
            readonly asked = vi.fn();
            readonly source = injectServerData<City>({
              rows: signal(CITIES),
              total: 9,
              error: this.error,
              paginationMode: "infinite",
              urlSync: false,
              forceMobile: phone,
              onQueryChange: this.asked,
            });
          }

          async function fail(own: boolean) {
            const fixture = TestBed.createComponent(ListHost);
            fixture.componentInstance.own.set(own);
            document.body.append(fixture.nativeElement as HTMLElement);
            fixture.autoDetectChanges();
            await fixture.whenStable();
            fixture.componentInstance.error.set(new Error("offline"));
            await fixture.whenStable();
            return fixture;
          }

          it("keeps the rows, with the failure and Retry under them", async () => {
            const fixture = await fail(false);
            expect(all(name)).toHaveLength(2);
            expect(order(all(name).at(-1)!, part("error")!)).toBe(true);
            const { asked } = fixture.componentInstance;
            asked.mockClear();
            part("retry-button")!.click();
            await fixture.whenStable();
            expect(asked).toHaveBeenCalledOnce();
          });

          it("draws the host's own error under the rows", async () => {
            await fail(true);
            const own = document.querySelector("#own-error")!;
            expect(own.textContent).toBe("offline");
            expect(order(all(name).at(-1)!, own)).toBe(true);
            expect(part("error")).toBeNull();
          });
        }
      );

      it("draws the host's loading, error and empty views in place of its own", async () => {
        @Component({
          imports: [AdaptDataTable],
          template: `
            <adapt-data-table
              [source]="source"
              [columns]="columns"
              [rowKey]="rowKey"
              [forceMobile]="false"
            >
              <ng-template #loading><p>Fetching cities</p></ng-template>
              <ng-template
                #error
                let-error
                let-retry="retry"
                let-retrying="retrying"
              >
                <button
                  type="button"
                  id="again"
                  [disabled]="retrying"
                  (click)="retry()"
                >
                  {{ error.message }}
                </button>
              </ng-template>
              <ng-template #empty let-noResults let-clear="clear">
                <button type="button" id="start-over" (click)="clear()">
                  {{ noResults ? "No match" : "No cities" }}
                </button>
              </ng-template>
            </adapt-data-table>
          `,
        })
        class ViewsHost extends Host {}

        const fixture = TestBed.createComponent(ViewsHost);
        document.body.append(fixture.nativeElement as HTMLElement);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        const host = fixture.componentInstance;
        const text = () => document.body.textContent;
        expect(text()).toContain("Fetching cities");
        expect(part("loading-table")).toBeNull();

        host.loading.set(false);
        host.error.set(new Error("offline"));
        await fixture.whenStable();
        expect(part("error")).toBeNull();
        const again = document.querySelector<HTMLButtonElement>("#again")!;
        expect(again.textContent.trim()).toBe("offline");
        const asked = host.asked.length;
        again.click();
        await fixture.whenStable();
        expect(host.asked.length).toBeGreaterThan(asked);

        host.error.set(null);
        await fixture.whenStable();
        expect(part("empty")).toBeNull();
        expect(text()).toContain("No cities");
        host.source().setSearch("zz");
        await fixture.whenStable();
        await vi.waitFor(() => {
          expect(text()).toContain("No match");
        });
        document.querySelector<HTMLButtonElement>("#start-over")!.click();
        await vi.waitFor(() => {
          expect(text()).toContain("No cities");
        });
      });

      it("marks a background refresh without replacing the rows", async () => {
        const fixture = await mount();
        const host = fixture.componentInstance;
        host.rows.set(CITIES);
        host.total.set(CITIES.length);
        host.loading.set(false);
        await fixture.whenStable();
        expect(part("row")).not.toBeNull();

        host.loading.set(true);
        await fixture.whenStable();
        expect(part("refresh-indicator")).not.toBeNull();
        expect(part("loading-table")).toBeNull();
        expect(part("root")?.getAttribute("aria-busy")).toBe("true");
        expect(part("root")?.getAttribute("data-refreshing")).toBe("");
      });

      it("renders a footer between the rows and the pager, and a panel beside the body", async () => {
        const fixture = await mount();
        const host = fixture.componentInstance;
        host.rows.set(CITIES);
        host.total.set(CITIES.length);
        host.loading.set(false);
        host.footer.set(true);
        host.panel.set(true);
        host.side.set("start");
        await fixture.whenStable();

        expect(part("table-footer")?.textContent).toContain("Under the table");
        expect(
          part("table-footer")!.compareDocumentPosition(part("footer")!) &
            Node.DOCUMENT_POSITION_FOLLOWING
        ).toBeTruthy();
        expect(part("table-region")).not.toBeNull();
        expect(part("table-region")?.style.flexDirection).toBe("row-reverse");
        expect(part("table-region-main")?.textContent).toContain("Amman");
        expect(part("table-region")?.textContent).toContain("Notes");

        host.side.set("end");
        await fixture.whenStable();
        expect(part("table-region")?.style.flexDirection).toBe("row");
      });

      it("reserves a column for row actions, and at least one when none are declared", async () => {
        @Component({
          imports: [AdaptTableSkeleton],
          template: `
            <adapt-table-skeleton
              [rows]="1"
              [columns]="0"
              variant="table"
              [labels]="labels"
              [hasActions]="true"
            />
          `,
        })
        class SkeletonHost {
          readonly labels: Required<TableLabels> = resolveLabels(undefined);
        }

        const fixture = TestBed.createComponent(SkeletonHost);
        document.body.append(fixture.nativeElement as HTMLElement);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        expect(all("loading-header-cell")).toHaveLength(2);
        expect(all("loading-line")[0]?.style.width).toBe("70%");
        expect(all("loading-line")[1]?.style.width).toBe("42%");
      });
    });
  });
}
