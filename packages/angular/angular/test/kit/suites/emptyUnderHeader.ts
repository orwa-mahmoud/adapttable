import { type AdaptTableFeature, type ColumnDef } from "@adapttable/angular";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component, input } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, vi } from "vitest";

import type { AngularKitUnderTest } from "../kit";

/** How long an opened overlay takes to move the focus into itself. */
const OVERLAY_FOCUS_MS = 50;

/**
 * The shared `emptyUnderHeader.test.ts` suite: what stays of the table when a
 * header filter matches no row, in every Angular kit.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function emptyUnderHeaderTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const { filters, headerFilters } = kit.features;
  return collectConformanceTests(({ describe, it, afterEach }) => {
    interface Row {
      id: string;
      name: string;
      amount: number;
    }
    const ROWS: Row[] = [
      { id: "ada", name: "Ada", amount: 4 },
      { id: "bea", name: "Bea", amount: 6 },
    ];
    const COLUMNS: ColumnDef<Row>[] = [
      { key: "name", header: "Name" },
      { key: "amount", header: "Amount" },
    ];
    const FILTERS = [{ key: "name", type: "text", label: "Name" }] as const;
    const FIELD = `${kitSelector("filter-header-cell")} :is(input[data-adapttable-part="filter-input"], [data-adapttable-part="filter-input"] input)`;

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [data]="data()"
          [loading]="loading()"
          [columns]="columns"
          [rowKey]="rowKey"
          [urlSync]="false"
          [forceMobile]="cards()"
          [defaults]="defaults()"
          [summaryRow]="largest"
          [features]="features()"
        />
      `,
    })
    class Host {
      readonly data = input<readonly Row[]>(ROWS);
      readonly loading = input(false);
      readonly cards = input(false);
      readonly defaults = input<{ search?: string }>({});
      readonly features = input<readonly AdaptTableFeature[]>([]);
      readonly columns = COLUMNS;
      readonly rowKey = (row: Row) => row.id;
      /** A total that needs a row, as a host may write it. */
      readonly largest = (rows: readonly Row[]) => ({
        amount: rows.reduce((a, b) => (a.amount > b.amount ? a : b)).id,
      });
    }

    const all = (name: string) => [
      ...document.querySelectorAll<HTMLElement>(kitSelector(name)),
    ];
    const rowIds = () =>
      [...document.querySelectorAll<HTMLElement>("tbody [data-row-id]")].map(
        (row) => row.dataset.rowId
      );

    async function mount(inputs: Readonly<Record<string, unknown>> = {}) {
      const fixture = TestBed.createComponent(Host);
      const given = {
        features: [filters([...FILTERS]), headerFilters()],
        ...inputs,
      };
      for (const [name, value] of Object.entries(given)) {
        fixture.componentRef.setInput(name, value);
      }
      document.body.append(fixture.nativeElement as HTMLElement);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      return {
        async set(changed: Readonly<Record<string, unknown>>): Promise<void> {
          for (const [name, value] of Object.entries(changed)) {
            fixture.componentRef.setInput(name, value);
          }
          await fixture.whenStable();
        },
        async openField(): Promise<HTMLInputElement> {
          const trigger = all(
            "filter-header-trigger"
          )[0]!.querySelector<HTMLElement>("button,summary")!;
          trigger.click();
          await fixture.whenStable();
          return vi.waitFor(() => {
            const field = document.querySelector<HTMLInputElement>(FIELD);
            expect(field).not.toBeNull();
            return field!;
          });
        },
        async type(field: HTMLInputElement, value: string): Promise<void> {
          field.value = value;
          field.dispatchEvent(new Event("input", { bubbles: true }));
          await fixture.whenStable();
        },
        async press(control: HTMLElement): Promise<void> {
          control.click();
          await fixture.whenStable();
        },
      };
    }

    afterEach(() => {
      document.body.replaceChildren();
    });

    describe(`a header filter that matches no row (${kit.name} Angular)`, () => {
      it("keeps the header, the field and the focus while the rows go and come back", async () => {
        const { openField, type } = await mount();
        const thead = document.querySelector("thead");
        const field = await openField();
        await new Promise((resolve) => setTimeout(resolve, OVERLAY_FOCUS_MS));
        field.focus();

        await type(field, "zzz");
        await vi.waitFor(() => {
          expect(all("empty")).toHaveLength(1);
        });
        expect(rowIds()).toEqual([]);
        expect(all("empty-clear")).toHaveLength(1);
        expect(document.querySelector("tfoot")).toBeNull();
        expect(document.querySelector("thead")).toBe(thead);
        expect(document.querySelector(FIELD)).toBe(field);
        expect(field.isConnected).toBe(true);
        expect(document.activeElement).toBe(field);

        await type(field, "Ada");
        await vi.waitFor(() => {
          expect(rowIds()).toEqual(["ada"]);
        });
        expect(all("empty")).toHaveLength(0);
        expect(document.querySelector("thead")).toBe(thead);
        expect(document.querySelector(FIELD)).toBe(field);
        expect(document.activeElement).toBe(field);
      });

      it("keeps the field and the focus while the next text is being answered", async () => {
        const { openField, type, set } = await mount();
        const thead = document.querySelector("thead");
        const field = await openField();
        await new Promise((resolve) => setTimeout(resolve, OVERLAY_FOCUS_MS));
        field.focus();
        const expectKept = () => {
          expect(document.querySelector("thead")).toBe(thead);
          expect(document.querySelector(FIELD)).toBe(field);
          expect(document.activeElement).toBe(field);
        };
        await type(field, "zzz");
        await vi.waitFor(() => {
          expect(all("empty")).toHaveLength(1);
        });

        // The request takes the rows away and reports a load of its own.
        await set({ data: [], loading: true });
        expect(all("loading")).toHaveLength(1);
        expect(all("empty")).toHaveLength(0);
        expect(all("loading-row").length).toBeGreaterThan(0);
        expect(all("loading-header-row")).toHaveLength(0);
        expectKept();

        await type(field, "");
        expect(all("loading")).toHaveLength(1);
        expectKept();

        await set({ data: ROWS, loading: false });
        await vi.waitFor(() => {
          expect(rowIds()).toEqual(["ada", "bea"]);
        });
        expect(all("loading")).toHaveLength(0);
        expectKept();
      });

      it("keeps the field when a filter's request takes the rows on screen away", async () => {
        const { openField, type, set } = await mount();
        const thead = document.querySelector("thead");
        const field = await openField();
        await type(field, "Ada");
        await vi.waitFor(() => {
          expect(rowIds()).toEqual(["ada"]);
        });
        await set({ data: [], loading: true });
        expect(all("loading")).toHaveLength(1);
        expect(document.querySelector("thead")).toBe(thead);
        expect(document.querySelector(FIELD)).toBe(field);
      });

      it.each<[when: string, first: { readonly loading: boolean }]>([
        ["from the start", { loading: true }],
        ["after a first frame that did not say so", { loading: false }],
      ])(
        "shows the skeleton alone on a filtered first load, loading %s",
        async (_when, first) => {
          const { set } = await mount({
            data: [],
            defaults: { search: "Ada" },
            ...first,
          });
          await set({ loading: true });
          expect(all("loading")).toHaveLength(1);
          expect(all("filter-header-trigger")).toHaveLength(0);
        }
      );

      it("shows the skeleton alone when no filter took the rows away", async () => {
        const { set } = await mount();
        await set({ data: [], loading: true });
        expect(all("loading")).toHaveLength(1);
        expect(all("filter-header-trigger")).toHaveLength(0);
      });

      it("brings the rows back from the empty view's own button", async () => {
        const { openField, type, press } = await mount();
        await type(await openField(), "zzz");
        await vi.waitFor(() => {
          expect(all("empty-clear")).toHaveLength(1);
        });
        await press(all("empty-clear")[0]!);
        await vi.waitFor(() => {
          expect(rowIds()).toEqual(["ada", "bea"]);
        });
        expect(all("empty")).toHaveLength(0);
      });

      it("shows the empty view alone when the table has no rows at all", async () => {
        await mount({ data: [] });
        expect(all("empty")).toHaveLength(1);
        expect(document.querySelector("thead")).toBeNull();
      });

      it.each<[where: string, inputs: Readonly<Record<string, unknown>>]>([
        ["without header filters", { features: [] }],
        ["on cards", { cards: true }],
      ])("shows the empty view alone %s", async (_where, inputs) => {
        await mount({ ...inputs, defaults: { search: "zzz" } });
        expect(all("empty")).toHaveLength(1);
        expect(document.querySelector("thead")).toBeNull();
      });
    });
  });
}
