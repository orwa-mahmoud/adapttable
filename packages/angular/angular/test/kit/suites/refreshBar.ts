import { type ColumnDef, injectServerData } from "@adapttable/angular";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, vi } from "vitest";

import type { AngularKitUnderTest } from "../kit";

interface City {
  id: string;
  name: string;
}

/**
 * The shared `refreshBar.test.ts` suite: a plain line first, then the bar of
 * the kit's library.
 *
 * @param kit - The kit under test.
 * @param isLibraryBar - Whether the drawn bar is the library's own.
 * @returns The tests, for the kit's runner to register.
 */
export function refreshBarTests(
  kit: AngularKitUnderTest,
  isLibraryBar: (bar: HTMLElement | null) => boolean
): readonly ConformanceTest[] {
  return collectConformanceTests(({ describe, it, afterEach }) => {
    @Component({
      imports: [kit.Table],
      template: `
        <adapt-data-table
          [source]="source"
          [columns]="columns"
          [rowKey]="rowKey"
          [urlSync]="false"
        />
      `,
    })
    class Host {
      readonly loading = signal(false);
      readonly columns: ColumnDef<City>[] = [
        { key: "name", header: "Name", accessor: (row) => row.name },
      ];
      readonly rowKey = (row: City) => row.id;
      readonly source = injectServerData<City>({
        rows: signal<readonly City[]>([{ id: "1", name: "Amman" }]),
        total: signal(1),
        loading: this.loading,
        urlSync: false,
        onQueryChange: () => undefined,
      });
    }

    /** The kit's request for the library's bar, which a subclass may replace. */
    const kitTable = kit.Table.prototype as unknown as {
      loadRefreshBar: () => Promise<unknown>;
    };

    const shownBar = () =>
      document.querySelector<HTMLElement>(
        '[data-adapttable-part="refresh-indicator"]'
      );

    async function mount() {
      const fixture = TestBed.createComponent(Host);
      document.body.append(fixture.nativeElement as HTMLElement);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      return fixture;
    }

    describe("the refresh bar", () => {
      afterEach(() => {
        vi.restoreAllMocks();
        document.body.replaceChildren();
      });

      it("is requested by the first refresh, and only once", async () => {
        const request = vi.spyOn(kitTable, "loadRefreshBar");
        const fixture = await mount();
        expect(request).not.toHaveBeenCalled();

        fixture.componentInstance.loading.set(true);
        await fixture.whenStable();
        await vi.waitFor(() => {
          expect(isLibraryBar(shownBar())).toBe(true);
        });
        expect(shownBar()?.getAttribute("aria-label")).toBeTruthy();

        fixture.componentInstance.loading.set(false);
        await fixture.whenStable();
        expect(shownBar()).toBeNull();
        fixture.componentInstance.loading.set(true);
        await fixture.whenStable();
        expect(isLibraryBar(shownBar())).toBe(true);
        expect(request).toHaveBeenCalledTimes(1);
      });

      it("stays a plain labelled line when the library's does not load", async () => {
        const failure = new Error("offline");
        vi.spyOn(kitTable, "loadRefreshBar").mockRejectedValue(failure);
        const reported = vi
          .spyOn(console, "error")
          .mockImplementation(() => undefined);
        const fixture = await mount();
        fixture.componentInstance.loading.set(true);
        await fixture.whenStable();
        await vi.waitFor(() => {
          expect(reported).toHaveBeenCalled();
        });
        expect(reported.mock.calls.flat()).toContain(failure);
        const line = shownBar();
        expect(line?.tagName).toBe("PROGRESS");
        expect(isLibraryBar(line)).toBe(false);
        expect(line?.getAttribute("aria-label")).toBeTruthy();
      });
    });
  });
}
