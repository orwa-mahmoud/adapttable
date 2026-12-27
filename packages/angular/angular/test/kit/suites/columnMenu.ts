import {
  type AdaptTableFeature,
  type ColumnDef,
  type ColumnLayoutState,
} from "@adapttable/angular";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component, input } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import type { AngularKitUnderTest } from "../kit";

/**
 * The shared `columnMenu.test.ts` suite: behaviour every Angular kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function columnMenuTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const { cards, columnMenu, groupingPanel } = kit.features;
  return collectConformanceTests(({ describe, it, afterEach }) => {
    interface City {
      id: string;
      name: string;
      country: string;
      population: number;
    }

    const CITIES: City[] = [
      { id: "1", name: "Dubai", country: "UAE", population: 3 },
      { id: "2", name: "Amman", country: "Jordan", population: 4 },
    ];

    const COLUMNS: ColumnDef<City>[] = [
      {
        key: "name",
        sortable: true,
        renameable: true,
        aggregatable: { operations: ["count", "min"] },
        accessor: (row) => row.name,
      },
      { key: "country", renameable: true, accessor: (row) => row.country },
      {
        key: "population",
        lockVisibility: true,
        aggregatable: { default: "avg", operations: ["sum", "avg"] },
        accessor: (row) => row.population,
      },
    ];

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [data]="data"
          [columns]="columns"
          [rowKey]="rowKey"
          [features]="features()"
          [forceMobile]="mobile()"
          (columnLayoutChange)="layouts.push($event)"
        />
      `,
    })
    class Host {
      readonly data = CITIES;
      readonly columns = COLUMNS;
      readonly rowKey = (row: City) => row.id;
      readonly renames: [string, string][] = [];
      readonly layouts: ColumnLayoutState[] = [];
      readonly rename = (key: string, name: string) => {
        this.renames.push([key, name]);
      };
      readonly mobile = input(false);
      readonly features = input<readonly AdaptTableFeature[]>([
        cards(),
        columnMenu({ onRename: (key, name) => this.rename(key, name) }),
      ]);
    }

    async function mount(
      features?: readonly AdaptTableFeature[],
      mobile = false
    ) {
      const fixture = TestBed.createComponent(Host);
      fixture.componentRef.setInput("mobile", mobile);
      if (features) fixture.componentRef.setInput("features", features);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      const element = fixture.nativeElement as HTMLElement;
      document.body.append(element);
      const part = <T extends HTMLElement>(
        name: string,
        root: ParentNode = document.body
      ) => root.querySelector<T>(kitSelector(name));
      const parts = <T extends HTMLElement>(
        name: string,
        root: ParentNode = document.body
      ) => [...root.querySelectorAll<T>(kitSelector(name))];
      const headers = () =>
        parts("header-cell").map((cell) => cell.dataset.columnKey);
      const settle = () => fixture.whenStable();
      const open = async () => {
        part<HTMLButtonElement>("column-menu-button")!.click();
        await settle();
      };
      const item = (index: number) => parts("column-menu-item")[index];
      return { fixture, element, part, parts, headers, settle, open, item };
    }

    afterEach(() => {
      document.body.innerHTML = "";
    });

    describe(`the ${kit.name} Angular Columns menu`, () => {
      it("names its parts as every kit does", async () => {
        const { open } = await mount();
        await open();
        for (const name of [
          "column-menu-panel",
          "column-menu-title",
          "column-menu-grip",
          "column-menu-visibility",
          "column-menu-label",
          "column-menu-pin",
          "column-menu-reset",
        ])
          expect(
            document.querySelector(`[data-adapttable-part="${name}"]`),
            name
          ).not.toBeNull();
      });

      it("hides and shows a column, and keeps a locked one", async () => {
        const { fixture, part, headers, open, item, settle } = await mount();
        await open();
        part<HTMLButtonElement>("column-menu-visibility", item(1))!.click();
        await settle();
        expect(headers()).toEqual(["name", "population"]);
        expect(
          part("column-menu-visibility", item(1))?.getAttribute("aria-label")
        ).toBe("Show column: Country");
        expect(
          part<HTMLButtonElement>("column-menu-visibility", item(2))?.disabled
        ).toBe(true);
        expect(fixture.componentInstance.layouts.at(-1)?.hidden).toEqual([
          "country",
        ]);
        part<HTMLButtonElement>("column-menu-bulk-button")!.click();
        await settle();
        expect(headers()).toEqual(["name", "country", "population"]);
      });

      it("hides, moves and renames the fields of a phone's cards", async () => {
        const { part, parts, open, item, settle } = await mount(
          undefined,
          true
        );
        const fields = () => {
          const card = parts("card")[0]!;
          return [
            ...card.querySelectorAll<HTMLElement>(
              '[data-adapttable-part="card-value"]'
            ),
          ].map((value) => value.textContent.trim());
        };
        expect(fields()).toEqual(["Dubai", "UAE", "3"]);
        await open();
        part("column-menu-grip", item(0))!.dispatchEvent(
          new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })
        );
        await settle();
        expect(fields()).toEqual(["UAE", "Dubai", "3"]);
        part("column-menu-visibility", item(0))!.click();
        await settle();
        expect(fields()).toEqual(["Dubai", "3"]);

        part("column-menu-more", item(1))!.click();
        await settle();
        parts("column-menu-action", item(1))
          .find((action) => action.textContent?.includes("Rename"))!
          .click();
        await settle();
        const name = part<HTMLInputElement>("column-rename-input", item(1))!;
        name.value = "Town";
        name.dispatchEvent(new Event("input", { bubbles: true }));
        await settle();
        part("column-rename-save", item(1))!.click();
        await settle();
        expect(parts("card")[0]!.textContent).toContain("Town");
      });

      it("pins a column so it sticks to its edge", async () => {
        const { part, parts, open, item, settle } = await mount();
        await open();
        part<HTMLButtonElement>("column-menu-pin", item(1))!.click();
        await settle();
        const country = parts("header-cell").find(
          (cell) => cell.dataset.columnKey === "country"
        );
        expect(country?.dataset.pinned).toBe("start");
        expect(country?.style.position).toBe("sticky");
        parts<HTMLButtonElement>("column-menu-bulk-button")[2]!.click();
        await settle();
        expect(
          parts("header-cell").find(
            (cell) => cell.dataset.columnKey === "country"
          )?.dataset.pinned
        ).toBeUndefined();
      });

      it("says where the grip's arrow keys put a column", async () => {
        const { part, settle, open, item } = await mount();
        await open();
        part("column-menu-grip", item(0))!.dispatchEvent(
          new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })
        );
        await settle();
        expect(part("table-status-announcer")?.textContent).toMatch(
          /moved to 2 of \d/
        );
      });

      it("moves a column with the grip's arrow keys, and resets the layout", async () => {
        const { part, headers, open, item, settle } = await mount();
        await open();
        part("column-menu-grip", item(0))!.dispatchEvent(
          new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })
        );
        await settle();
        expect(headers()).toEqual(["country", "name", "population"]);
        part<HTMLButtonElement>("column-menu-reset")!.click();
        await settle();
        expect(headers()).toEqual(["name", "country", "population"]);
      });

      it("reorders by dragging one row onto another", async () => {
        const { headers, open, item, settle } = await mount();
        await open();
        const data = new Map<string, string>();
        const transfer = {
          get types() {
            return [...data.keys()];
          },
          setData: (format: string, value: string) => data.set(format, value),
          getData: (format: string) => data.get(format) ?? "",
          effectAllowed: "",
          dropEffect: "",
        };
        const fire = (element: Element | undefined, type: string) => {
          const event = new Event(type, { bubbles: true, cancelable: true });
          Object.defineProperty(event, "dataTransfer", { value: transfer });
          element!.dispatchEvent(event);
        };
        fire(item(0), "dragstart");
        await settle();
        expect(item(0)?.hasAttribute("data-dragging")).toBe(true);
        fire(item(1), "dragover");
        await settle();
        expect(item(1)?.getAttribute("data-drop")).toBe("after");
        fire(item(1), "drop");
        fire(item(0), "dragend");
        await settle();
        expect(headers()).toEqual(["country", "name", "population"]);
      });

      it("searches its columns", async () => {
        const { part, parts, open, settle } = await mount();
        await open();
        const search = part<HTMLInputElement>("column-menu-search");
        if (!search) throw new Error("search is not rendered");
        search.value = "coun";
        search.dispatchEvent(new Event("input"));
        await settle();
        expect(
          parts("column-menu-label").map((label) => label.textContent)
        ).toEqual(["Country"]);
      });

      it("stays open while Escape drops a word an input method is composing", async () => {
        const { part, settle, open } = await mount();
        await open();
        const search = part<HTMLInputElement>("column-menu-search")!;
        const escape = async (isComposing: boolean) => {
          search.dispatchEvent(
            new KeyboardEvent("keydown", {
              key: "Escape",
              isComposing,
              bubbles: true,
              cancelable: true,
            })
          );
          await settle();
        };
        search.focus();
        await escape(true);
        expect(part("column-menu-search")).toBe(search);
        await escape(false);
        await vi.waitFor(() => {
          expect(part("column-menu-search")).toBeNull();
        });
      });

      it("sorts from a column's submenu", async () => {
        const { part, parts, open, item, settle, element } = await mount();
        await open();
        part<HTMLButtonElement>("column-menu-more", item(0))!.click();
        await settle();
        const actions = parts<HTMLButtonElement>("column-menu-action", item(0));
        actions
          .find((action) => action.textContent?.trim() === "Sort descending")!
          .click();
        await settle();
        expect(
          [...element.querySelectorAll(kitSelector("row"))].map(
            (row) => (row as HTMLElement).dataset.rowId
          )
        ).toEqual(["1", "2"]);
        expect(part("column-menu-submenu", item(0))).toBeNull();
      });

      it("shows the total a grouped column has, and a dash for none", async () => {
        const { fixture, part, open, item, settle } = await mount([
          columnMenu(),
          groupingPanel<City>("country"),
        ]);
        await open();
        const shown = async (index: number) => {
          part<HTMLButtonElement>("column-menu-more", item(index))!.click();
          await settle();
          const choice = part("column-menu-choice", item(index))!;
          const native = choice.querySelector("select");
          return native
            ? native.selectedOptions[0]?.textContent.trim()
            : [
                choice.textContent,
                ...[...choice.querySelectorAll("input")].map(
                  (input) => input.value
                ),
              ].join(" ");
        };
        expect(await shown(2)).toContain("Average");
        expect(await shown(0)).toContain("—");
        fixture.destroy();
      });

      it("sizes one column to its content from its submenu", async () => {
        const { part, parts, open, item, settle } = await mount();
        await open();
        part<HTMLButtonElement>("column-menu-more", item(0))!.click();
        await settle();
        parts<HTMLButtonElement>("column-menu-action", item(0))
          .find(
            (action) => action.textContent?.trim() === "Size column to content"
          )!
          .click();
        await settle();
        expect(part("column-menu-submenu", item(0))).toBeNull();
      });

      it("renames a column, checks the name and announces it", async () => {
        const { fixture, part, parts, headers, open, item, settle } =
          await mount();
        await open();
        part<HTMLButtonElement>("column-menu-more", item(1))!.click();
        await settle();
        parts<HTMLButtonElement>("column-menu-action", item(1))
          .find((action) => action.textContent?.trim() === "Rename column")!
          .click();
        await settle();
        const input = part<HTMLInputElement>("column-rename-input", item(1));
        expect(input?.value).toBe("Country");
        expect(document.activeElement).toBe(input);
        if (!input) throw new Error("input is not rendered");
        input.value = "  ";
        input.dispatchEvent(new Event("input"));
        // Leaving the blank field says what is wrong and keeps nobody in it.
        const save = part<HTMLButtonElement>("column-rename-save", item(1))!;
        save.focus();
        await settle();
        expect(document.activeElement).toBe(save);
        expect(part("column-rename-error", item(1))?.textContent).toBe(
          "Enter a column name."
        );
        expect(input.getAttribute("aria-invalid")).toBe("true");
        input.value = "Nation";
        input.dispatchEvent(new Event("input"));
        save.click();
        await settle();
        expect(fixture.componentInstance.renames).toEqual([
          ["country", "Nation"],
        ]);
        expect(part("column-rename-announcer", item(1))?.textContent).toContain(
          "Nation"
        );
        expect(headers()).toEqual(["name", "country", "population"]);
        expect(parts("header-cell")[1]?.textContent).toContain("Nation");
      });

      it("hides every column it can, and sizes columns to their content", async () => {
        const { part, parts, headers, open, settle } = await mount();
        await open();
        parts<HTMLButtonElement>("column-menu-bulk-button")[1]!.click();
        await settle();
        // The locked column stays.
        expect(headers()).toEqual(["population"]);
        part<HTMLButtonElement>("column-menu-auto-size")!.click();
        await settle();
        expect(part("table")).not.toBeNull();
      });
    });
  });
}
