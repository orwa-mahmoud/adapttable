import { type AdaptTableFeature, type ColumnDef } from "@adapttable/angular";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component, input } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, vi } from "vitest";

import type { AngularKitUnderTest } from "../kit";

/**
 * The shared `cellNavigation.test.ts` suite: behaviour every Angular kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function cellNavigationTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const { cellNavigation, filters, headerFilters, selection } = kit.features;
  return collectConformanceTests(({ describe, it, afterEach }) => {
    /**
     * Cell navigation through the each kit table — the host hears the selected
     * rectangle as the reader extends it with the keyboard.
     */

    interface City {
      id: string;
      name: string;
      country: string;
    }

    const CITIES: City[] = [
      { id: "1", name: "Amman", country: "Jordan" },
      { id: "2", name: "Dubai", country: "UAE" },
      { id: "3", name: "Irbid", country: "Jordan" },
    ];

    const COLUMNS: ColumnDef<City>[] = [
      { key: "name", header: "Name", accessor: (row) => row.name },
      { key: "country", header: "Country", accessor: (row) => row.country },
    ];

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [data]="data"
          [columns]="columns"
          [rowKey]="rowKey"
          [features]="features()"
        />
      `,
    })
    class Host {
      readonly features = input.required<readonly AdaptTableFeature[]>();
      readonly data = CITIES;
      readonly columns = COLUMNS;
      readonly rowKey = (row: City) => row.id;
    }

    async function mount(
      onRangeChange = vi.fn(),
      extra: readonly AdaptTableFeature[] = []
    ) {
      const fixture = TestBed.createComponent(Host);
      fixture.componentRef.setInput("features", [
        cellNavigation({ onRangeChange }),
        ...extra,
      ]);
      document.body.append(fixture.nativeElement as HTMLElement);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      return { onRangeChange, settle: () => fixture.whenStable() };
    }

    function cells(): HTMLElement[] {
      return [...document.querySelectorAll<HTMLElement>(kitSelector("cell"))];
    }

    function press(key: string, shiftKey = false): void {
      (document.activeElement as HTMLElement).dispatchEvent(
        new KeyboardEvent("keydown", { key, shiftKey, bubbles: true })
      );
    }

    /** The body cells written to, attributes and content, by an action. */
    async function cellsWritten(
      act: () => void,
      settle: () => Promise<unknown>
    ): Promise<ReadonlySet<Element | null>> {
      const records: MutationRecord[] = [];
      const observer = new MutationObserver((delivered) => {
        records.push(...delivered);
      });
      const body = document
        .querySelector(kitSelector("cell"))!
        .closest("tbody")!;
      observer.observe(body, {
        attributes: true,
        characterData: true,
        childList: true,
        subtree: true,
      });
      // A library may finish a control just after its first draw: the action
      // comes once a whole turn of the event loop has written nothing.
      let before: number;
      do {
        before = records.length;
        await settle();
        await new Promise((resolve) => setTimeout(resolve));
      } while (records.length > before);
      records.length = 0;
      act();
      await settle();
      records.push(...observer.takeRecords());
      observer.disconnect();
      return new Set(
        records.map(({ target }) =>
          (target instanceof Element ? target : target.parentElement!).closest(
            "td, th"
          )
        )
      );
    }

    afterEach(() => {
      document.body.replaceChildren();
    });

    describe(`cellNavigation({ onRangeChange }) (${kit.name} Angular)`, () => {
      it("leaves the cells alone while a header's filter is used", async () => {
        const { onRangeChange, settle } = await mount(vi.fn(), [
          filters([{ key: "country", type: "text", label: "Country" }]),
          headerFilters(),
        ]);
        onRangeChange.mockClear();
        document
          .querySelector(kitSelector("filter-header-trigger"))!
          .querySelector<HTMLElement>("button,summary")!
          .click();
        await settle();
        const panel = await vi.waitFor(() => {
          const open = document.querySelector<HTMLElement>(
            kitSelector("filter-header-cell")
          );
          expect(open).not.toBeNull();
          return open!;
        });
        panel.click();
        panel.dispatchEvent(
          new MouseEvent("click", { bubbles: true, ctrlKey: true })
        );
        await settle();
        expect(onRangeChange).not.toHaveBeenCalled();
      });

      it("selects a column from its header's text inside a document being edited", async () => {
        const { onRangeChange, settle } = await mount();
        const page = document.createElement("div");
        page.setAttribute("contenteditable", "true");
        page.append(...document.body.childNodes);
        document.body.append(page);
        const text = document.createElement("b");
        document.querySelector(kitSelector("header-cell"))!.append(text);
        text.click();
        await settle();
        expect(onRangeChange).toHaveBeenLastCalledWith({
          anchor: { row: 0, col: 0 },
          head: { row: 2, col: 0 },
        });
      });

      it("tells the host each rectangle the reader selects, and null when it collapses", async () => {
        const { onRangeChange, settle } = await mount();
        expect(onRangeChange).toHaveBeenLastCalledWith(null);
        onRangeChange.mockClear();

        cells()[0]!.focus();
        await settle();
        expect(onRangeChange).not.toHaveBeenCalled();

        press("ArrowDown", true);
        await settle();
        expect(onRangeChange).toHaveBeenLastCalledWith({
          anchor: { row: 0, col: 0 },
          head: { row: 1, col: 0 },
        });

        press("ArrowRight", true);
        await settle();
        expect(onRangeChange).toHaveBeenLastCalledWith({
          anchor: { row: 0, col: 0 },
          head: { row: 1, col: 1 },
        });

        press("ArrowUp");
        await settle();
        expect(onRangeChange).toHaveBeenLastCalledWith(null);
        expect(onRangeChange).toHaveBeenCalledTimes(3);
      });

      it("writes only to the two cells the focus moves between", async () => {
        const { settle } = await mount();
        const [first, , below] = cells();
        first!.focus();
        await settle();
        const written = await cellsWritten(() => press("ArrowDown"), settle);
        expect(document.activeElement).toBe(below);
        expect([...written].filter((cell) => cell !== null)).toHaveLength(2);
        expect(written).toContain(first);
        expect(written).toContain(below);
      });

      it("writes only to the row it selects", async () => {
        const { settle } = await mount(undefined, [selection()]);
        const rows = [
          ...document.querySelectorAll<HTMLElement>(kitSelector("row")),
        ];
        const box = rows[1]!.querySelector<HTMLElement>(
          'input[type="checkbox"], [role="checkbox"]'
        )!;
        const written = await cellsWritten(() => box.click(), settle);
        expect(box.closest("td, th")).not.toBeNull();
        const strays = [...written].filter(
          (cell) => cell !== null && !rows[1]!.contains(cell)
        );
        expect(strays).toEqual([]);
        expect(written.size).toBeGreaterThan(0);
      });
    });
  });
}
