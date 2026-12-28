import {
  AdaptCellTemplate,
  type AdaptTableFeature,
  type ColumnDef,
  injectFrontendData,
  type PaginationMode,
} from "@adapttable/angular";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { afterEveryRender, Component, input, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, vi } from "vitest";

import { type AngularKitUnderTest, checkboxIn, isChecked } from "../kit";

/**
 * The shared `dataTable.test.ts` suite: behaviour every Angular kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function dataTableTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const { editing, rowReorder, virtualize, selection } = kit.features;
  return collectConformanceTests(({ describe, it, afterEach }) => {
    interface City {
      id: string;
      name: string;
      country: string;
    }

    const CITIES: City[] = Array.from({ length: 30 }, (_, i) => ({
      id: String(i + 1),
      name: `City ${String(i + 1).padStart(2, "0")}`,
      country: i % 2 === 0 ? "UAE" : "Jordan",
    }));

    const COLUMNS: ColumnDef<City>[] = [
      { key: "name", sortable: true, accessor: (row) => row.name },
      { key: "country", mobileLabel: "Land", accessor: (row) => row.country },
    ];

    function queryParts(element: HTMLElement) {
      const part = <T extends HTMLElement>(name: string) =>
        element.querySelector<T>(kitSelector(name));
      const parts = <T extends HTMLElement>(name: string) => [
        ...element.querySelectorAll<T>(kitSelector(name)),
      ];
      return { part, parts };
    }

    @Component({
      imports: [AdaptDataTable, AdaptCellTemplate],
      template: `
        <adapt-data-table
          [data]="data()"
          [columns]="columns"
          [rowKey]="rowKey"
          [defaults]="{ limit: 5 }"
          [forceMobile]="mobile()"
          searchPlaceholder="Find a city"
          [features]="features"
          [onRowsChange]="onRows"
          [loading]="loading()"
          [prefetch]="prefetch"
          [scrollToTopOnChange]="scrollBack()"
          [scrollTopGap]="gap()"
          [stickyTop]="top()"
        >
          <ng-template adaptCellTemplate="country" let-value="value">
            <b class="country">{{ value }}</b>
          </ng-template>
        </adapt-data-table>
      `,
    })
    class Host {
      readonly data = signal<readonly City[]>(CITIES);
      readonly mobile = signal<boolean | undefined>(undefined);
      readonly selected = signal<readonly string[] | undefined>(undefined);
      readonly loading = signal(false);
      readonly scrollBack = signal(true);
      readonly gap = signal(8);
      readonly top = signal(0);
      readonly columns = COLUMNS;
      readonly rowKey = (row: City) => row.id;
      readonly features = [
        selection({
          selectedIds: this.selected,
          onSelectionChange: (ids: string[]) => {
            this.changes.push(ids);
          },
        }),
      ];
      readonly changes: string[][] = [];
      readonly rowsSeen: (readonly City[])[] = [];
      readonly prefetch = vi.fn();
      readonly onRows = (rows: readonly City[]) => {
        this.rowsSeen.push(rows);
      };
    }

    async function mount() {
      const fixture = TestBed.createComponent(Host);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      const element = fixture.nativeElement as HTMLElement;
      const { part, parts } = queryParts(element);
      const ids = () => parts("row").map((row) => row.dataset.rowId);
      return {
        fixture,
        element,
        part,
        parts,
        ids,
        settle: () => fixture.whenStable(),
      };
    }

    describe(`the ${kit.name} Angular table`, () => {
      it("fills a column from the host's cell template", async () => {
        const { element } = await mount();
        expect(element.querySelector(".country")?.textContent?.trim()).toBe(
          "UAE"
        );
      });

      it("hands the host each page of rows it draws, once per change", async () => {
        const { fixture, part, settle } = await mount();
        const seen = fixture.componentInstance.rowsSeen;
        expect(seen.at(-1)?.map((row) => row.id)).toEqual([
          "1",
          "2",
          "3",
          "4",
          "5",
        ]);
        const calls = seen.length;
        fixture.componentInstance.selected.set(["1"]);
        await settle();
        expect(seen).toHaveLength(calls);
        fixture.componentInstance.loading.set(true);
        await settle();
        fixture.componentInstance.loading.set(false);
        await settle();
        expect(seen).toHaveLength(calls);
        part<HTMLButtonElement>("page-next")!.click();
        await settle();
        expect(seen.at(-1)?.map((row) => row.id)).toEqual([
          "6",
          "7",
          "8",
          "9",
          "10",
        ]);
      });

      it("prefetches a desktop row the pointer enters, and never from a card", async () => {
        const { fixture, parts, settle } = await mount();
        const { prefetch } = fixture.componentInstance;
        parts("row")[1]!.dispatchEvent(new MouseEvent("mouseenter"));
        expect(prefetch).toHaveBeenCalledExactlyOnceWith(CITIES[1]);
        fixture.componentInstance.mobile.set(true);
        await settle();
        parts("card")[0]!.dispatchEvent(new MouseEvent("mouseenter"));
        expect(prefetch).toHaveBeenCalledTimes(1);
      });

      for (const { place, label, mobile, asked } of [
        { place: "row", label: "Select row", mobile: false, asked: ["1"] },
        {
          place: "selection-header",
          label: "Select all",
          mobile: false,
          asked: ["1", "2", "3", "4", "5"],
        },
        { place: "card", label: "Select row", mobile: true, asked: ["1"] },
      ]) {
        it(`names a ${place} checkbox and puts it back when the host refuses, every time`, async () => {
          const { fixture, part, settle } = await mount();
          const { changes, selected } = fixture.componentInstance;
          selected.set([]);
          fixture.componentInstance.mobile.set(mobile);
          await settle();
          const box = () => checkboxIn(part(place)!);
          expect(box().getAttribute("aria-label")).toBe(label);
          for (const times of [1, 2]) {
            box().click();
            await settle();
            expect(changes).toHaveLength(times);
            expect(changes.at(-1)).toEqual(asked);
            expect(isChecked(box())).toBe(false);
          }
          selected.set(asked);
          await settle();
          expect(isChecked(box())).toBe(true);
        });
      }

      it("marks the page shown, whatever turned it", async () => {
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
        class Turned {
          readonly source = injectFrontendData<City>({
            data: CITIES,
            urlSync: false,
            defaults: { limit: 5 },
          });
          readonly columns = COLUMNS;
          readonly rowKey = (row: City) => row.id;
        }
        const fixture = TestBed.createComponent(Turned);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        const { source } = fixture.componentInstance;
        const marked = () =>
          (fixture.nativeElement as HTMLElement)
            .querySelector('[data-adapttable-part="pager"] [aria-current]')
            ?.textContent?.trim();
        source().setPage(2);
        await fixture.whenStable();
        expect(marked()).toBe("2");
        // More pages, and the first of them.
        source().setLimit(2);
        await fixture.whenStable();
        expect(marked()).toBe("1");
        source().setPage(2);
        await fixture.whenStable();
        expect(marked()).toBe("2");
      });

      it("keeps the focus in the pager from page to page", async () => {
        const { parts, settle } = await mount();
        const link = (name: string, text = "") =>
          [
            ...parts("footer")[0]!.querySelectorAll<HTMLElement>(
              `[data-adapttable-part="${name}"]`
            ),
          ].find((item) => item.textContent.trim().includes(text))!;
        const press = async (item: HTMLElement) => {
          item.focus();
          item.click();
          await settle();
        };
        await press(link("page-number", "2"));
        expect(document.activeElement).toBe(link("page-number", "2"));
        await press(link("page-number", "1"));
        expect(document.activeElement).toBe(link("page-number", "1"));
        await press(link("page-number", "1"));
        expect(document.activeElement).toBe(link("page-number", "1"));
        await press(link("page-next"));
        expect(parts("footer")[0]!.contains(document.activeElement)).toBe(true);
      });

      it.each([
        ["page-next", 1],
        ["page-prev", -1],
      ] as const)(
        "hands the focus to the current page once %s turns itself off",
        async (name, step) => {
          const { fixture, parts, settle } = await mount();
          // A browser takes the focus off a button as it is disabled.
          const drop = new MutationObserver(() => {
            const held = document.activeElement;
            if (held instanceof HTMLButtonElement && held.disabled) held.blur();
          });
          drop.observe(document.body, { attributes: true, subtree: true });
          const footer = () => parts("footer")[0]!;
          const current = () =>
            footer().querySelector<HTMLElement>("[aria-current]")!;
          const last = Math.ceil(CITIES.length / 5);
          if (step < 0) {
            footer()
              .querySelector<HTMLElement>('[data-adapttable-part="page-next"]')!
              .click();
            await settle();
          }
          for (let page = 1; page < (step < 0 ? 2 : last); page++) {
            const arrow = footer().querySelector<HTMLElement>(
              `[data-adapttable-part="${name}"]`
            )!;
            arrow.focus();
            arrow.click();
            await settle();
          }
          drop.disconnect();
          expect(current().textContent.trim()).toBe(
            step < 0 ? "1" : String(last)
          );
          expect(document.activeElement).toBe(current());
          fixture.destroy();
        }
      );

      it("draws nothing again while a file is dragged over a plain table", async () => {
        const { part, settle } = await mount();
        const rendered = vi.fn();
        TestBed.runInInjectionContext(() => afterEveryRender(rendered));
        await settle();
        rendered.mockClear();
        part("row")!.dispatchEvent(new Event("dragover", { bubbles: true }));
        await settle();
        expect(rendered).not.toHaveBeenCalled();
      });

      it("loads more rows on a phone instead of paging", async () => {
        const { fixture, part, parts, settle } = await mount();
        fixture.componentInstance.mobile.set(true);
        await settle();
        expect(part("footer")).toBeNull();
        expect(parts("card")).toHaveLength(5);
        const button = part<HTMLButtonElement>("load-more-button");
        expect(button?.textContent?.trim()).toBe("Load more");
        button!.click();
        await settle();
        expect(parts("card")).toHaveLength(10);
      });
    });

    describe(`${kit.name} Angular scroll back`, () => {
      /** jsdom has no layout: the table's root sits 300px above the viewport. */
      function stubLayout(): void {
        vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
          function (this: Element) {
            const top =
              this.getAttribute("data-adapttable-part") === "root" ? -300 : 0;
            return {
              x: 0,
              y: top,
              top,
              left: 0,
              right: 960,
              bottom: top + 40,
              width: 960,
              height: 40,
              toJSON: () => ({}),
            };
          }
        );
        vi.spyOn(window, "scrollBy").mockImplementation(() => undefined);
      }

      afterEach(() => {
        vi.restoreAllMocks();
      });

      it("scrolls back below the sticky chrome when the page changes, not on first paint", async () => {
        stubLayout();
        const { fixture, part, settle } = await mount();
        expect(window.scrollBy).not.toHaveBeenCalled();
        fixture.componentInstance.top.set(64);
        fixture.componentInstance.gap.set(20);
        await settle();
        expect(window.scrollBy).not.toHaveBeenCalled();
        part<HTMLButtonElement>("page-next")!.click();
        await settle();
        expect(window.scrollBy).toHaveBeenCalledExactlyOnceWith({
          top: -384,
          behavior: "smooth",
        });
      });

      it("stays put when the host turns scrolling back off", async () => {
        stubLayout();
        const { fixture, part, settle } = await mount();
        fixture.componentInstance.scrollBack.set(false);
        await settle();
        part<HTMLButtonElement>("page-next")!.click();
        await settle();
        expect(window.scrollBy).not.toHaveBeenCalled();
      });

      it("does not scroll back when Load more grows a phone's list", async () => {
        stubLayout();
        const { fixture, part, settle } = await mount();
        fixture.componentInstance.mobile.set(true);
        await settle();
        part<HTMLButtonElement>("load-more-button")!.click();
        await settle();
        expect(window.scrollBy).not.toHaveBeenCalled();
      });
    });

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [data]="data"
          [columns]="columns"
          [rowKey]="rowKey"
          [defaults]="{ limit: 10 }"
          [features]="features()"
          [paginationMode]="paginationMode()"
          [maxHeight]="maxHeight()"
          [forceMobile]="forceMobile()"
        />
      `,
    })
    class FeatureHost {
      readonly features = input<readonly AdaptTableFeature[]>([]);
      readonly paginationMode = input<PaginationMode | undefined>(undefined);
      readonly maxHeight = input<number | string | undefined>(undefined);
      readonly forceMobile = input<boolean | undefined>(undefined);
      readonly data = CITIES;
      readonly columns: ColumnDef<City>[] = [
        {
          key: "name",
          accessor: (row) => row.name,
          editable: true,
        },
        { key: "country", accessor: (row) => row.country },
      ];
      readonly rowKey = (row: City) => row.id;
    }

    async function mountFeatures(options: {
      features: readonly AdaptTableFeature[];
      paginationMode?: PaginationMode;
      maxHeight?: number | string;
      forceMobile?: boolean;
    }) {
      const fixture = TestBed.createComponent(FeatureHost);
      fixture.componentRef.setInput("features", options.features);
      if (options.paginationMode !== undefined) {
        fixture.componentRef.setInput("paginationMode", options.paginationMode);
      }
      if (options.maxHeight !== undefined) {
        fixture.componentRef.setInput("maxHeight", options.maxHeight);
      }
      if (options.forceMobile !== undefined) {
        fixture.componentRef.setInput("forceMobile", options.forceMobile);
      }
      fixture.autoDetectChanges();
      await fixture.whenStable();
      const element = fixture.nativeElement as HTMLElement;
      document.body.append(element);
      return {
        fixture,
        element,
        ...queryParts(element),
        settle: () => fixture.whenStable(),
      };
    }

    afterEach(() => {
      document.body.replaceChildren();
    });

    describe(`${kit.name} Angular editing and virtualize`, () => {
      it("ignores a double-click when editing is not composed", async () => {
        const { part, parts, settle } = await mountFeatures({ features: [] });
        const cell = parts("cell")[0];
        expect(cell).not.toBeUndefined();
        cell!.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        await settle();
        expect(part("edit-cell-editor")).toBeNull();
        expect(part("edit-cell-activate")).toBeNull();
      });

      it("edits a field on a phone card and hands the host the parsed value", async () => {
        const onCellEdit = vi.fn();
        const { part, parts, settle, element } = await mountFeatures({
          features: [editing(onCellEdit)],
          forceMobile: true,
        });
        expect(parts("card").length).toBeGreaterThan(0);
        expect(part("table")).toBeNull();
        const activate = element.querySelector<HTMLElement>(
          `${kitSelector("card-value")} ${kitSelector("edit-cell-activate")}`
        );
        expect(activate).not.toBeNull();
        activate!.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        await settle();
        const editor = part<HTMLInputElement>("edit-cell-editor");
        expect(editor).not.toBeNull();
        editor!.value = "Card edit";
        editor!.dispatchEvent(new Event("input"));
        editor!.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
        );
        await settle();
        expect(onCellEdit).toHaveBeenCalledOnce();
        expect(onCellEdit.mock.calls[0]?.[1]).toBe("name");
        expect(onCellEdit.mock.calls[0]?.[2]).toBe("Card edit");
      });

      it("warns when virtualize is composed on a paged table", async () => {
        const warn = vi
          .spyOn(console, "warn")
          .mockImplementation(() => undefined);
        await mountFeatures({
          features: [virtualize()],
          paginationMode: "paged",
        });
        expect(warn).toHaveBeenCalled();
        warn.mockRestore();
      });

      it("windows an infinite body and sizes the scroll box", async () => {
        const { part, parts } = await mountFeatures({
          features: [
            virtualize({
              estimateRowSize: 40,
              estimateCardSize: 120,
              virtualOverscan: 2,
              virtualScrollMargin: 0,
            }),
            rowReorder(vi.fn()),
          ],
          paginationMode: "infinite",
          maxHeight: 240,
        });
        const box = part("scroll-box");
        expect(box?.style.maxHeight).toBe("240px");
        expect(box?.style.overflow).toBe("auto");
        // jsdom has no measured viewport: the window is armed with a spacer
        // rather than mounted rows (same as the headless virtualize tests).
        const spacer = part("virtual-spacer");
        expect(spacer).not.toBeNull();
        expect(spacer!.querySelector("td")!.style.height).toMatch(
          /^[1-9]\d*px$/
        );
        // The reorder column is drawn and the spacer spans it with the data.
        const [reorderHeader] = parts("reorder-header");
        expect(reorderHeader!.getAttribute("aria-label")).toBe("Reorder row");
        expect(spacer!.querySelector("td")!.colSpan).toBe(COLUMNS.length + 1);
      });

      it("accepts a string maxHeight on the scroll box", async () => {
        const { part } = await mountFeatures({
          features: [virtualize()],
          paginationMode: "infinite",
          maxHeight: "50vh",
        });
        expect(part("scroll-box")?.style.maxHeight).toBe("50vh");
      });

      it("windows phone cards inside the capped card list, and scrolling moves the window", async () => {
        // jsdom lays nothing out: give the card list the height its cap sets and
        // a scroll position the test controls.
        let scrollTop = 0;
        const height = Object.getOwnPropertyDescriptor(
          HTMLElement.prototype,
          "offsetHeight"
        );
        Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
          configurable: true,
          get(this: HTMLElement) {
            const part = this.dataset.adapttablePart;
            if (part === "cards") return 320;
            return part === "card" ? 160 : 0;
          },
        });
        const top = Object.getOwnPropertyDescriptor(
          Element.prototype,
          "scrollTop"
        );
        Object.defineProperty(Element.prototype, "scrollTop", {
          configurable: true,
          get(this: Element) {
            return this.getAttribute("data-adapttable-part") === "cards"
              ? scrollTop
              : 0;
          },
          set() {
            // The virtualizer's own scrolls are not what this test moves.
          },
        });
        try {
          const { part, parts, settle } = await mountFeatures({
            features: [
              virtualize({ estimateCardSize: 160, virtualOverscan: 0 }),
            ],
            paginationMode: "infinite",
            maxHeight: 320,
            forceMobile: true,
          });
          const list = part("cards")!;
          expect(list.style.maxHeight).toBe("320px");
          expect(list.style.overflowY).toBe("auto");
          const titles = () =>
            parts("card").map((card) =>
              card.querySelector(kitSelector("card-value"))!.textContent.trim()
            );
          expect(titles()).toEqual(["City 01", "City 02"]);

          scrollTop = 1600;
          list.dispatchEvent(new Event("scroll"));
          await settle();
          expect(titles()).toEqual(["City 11", "City 12"]);
        } finally {
          if (height)
            Object.defineProperty(
              HTMLElement.prototype,
              "offsetHeight",
              height
            );
          if (top) Object.defineProperty(Element.prototype, "scrollTop", top);
        }
      });
    });

    describe(`${kit.name} Angular phone card captions`, () => {
      @Component({
        imports: [AdaptDataTable],
        template: `
          <adapt-data-table
            [data]="rows"
            [columns]="columns"
            [rowKey]="rowKey"
            [forceMobile]="true"
          />
        `,
      })
      class CaptionHost {
        readonly rows: City[] = CITIES.slice(0, 1);
        readonly rowKey = (row: City) => row.id;
        readonly columns: ColumnDef<City>[] = [
          {
            key: "name",
            header: "City",
            mobileLabel: "",
            accessor: (row) => row.name,
          },
          { key: "country", header: "Country", accessor: (row) => row.country },
        ];
      }

      it("captions a field by its header and drops the caption an empty mobileLabel asks to", async () => {
        const fixture = TestBed.createComponent(CaptionHost);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        const { parts } = queryParts(fixture.nativeElement as HTMLElement);
        const rows = parts("card-row");
        expect(rows).toHaveLength(2);
        expect(rows[0]!.querySelector(kitSelector("card-label"))).toBeNull();
        expect(rows[0]!.textContent.trim()).toBe("City 01");
        expect(
          parts("card-label").map((label) => label.textContent.trim())
        ).toEqual(["Country"]);
      });
    });
  });
}
