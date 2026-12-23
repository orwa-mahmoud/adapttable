/**
 * Cell navigation through the unstyled table — the host hears the selected
 * rectangle as the reader extends it with the keyboard.
 */
import type { ColumnDef } from "@adapttable/angular";
import { cellNavigation } from "@adapttable/angular-unstyled/cell-navigation";
import { Component, input } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { cellNavigationTests } from "../../angular/test/kit/suites/cellNavigation";
import { kit } from "../testing/kit";
import { AdaptDataTable } from "./dataTable";

for (const test of cellNavigationTests(kit)) it(test.name, test.run);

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
  {
    key: "name",
    header: "Name",
    sortable: true,
    accessor: (row) => row.name,
  },
  { key: "country", header: "Country", accessor: (row) => row.country },
];

@Component({
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="data"
      [columns]="columns"
      [rowKey]="rowKey"
      [urlSync]="false"
      [features]="features()"
    />
  `,
})
class Host {
  readonly features = input.required<ReturnType<typeof cellNavigation>[]>();
  readonly data = CITIES;
  readonly columns = COLUMNS;
  readonly rowKey = (row: City) => row.id;
}

async function mount(onRangeChange = vi.fn()) {
  const fixture = TestBed.createComponent(Host);
  fixture.componentRef.setInput("features", [
    cellNavigation({ onRangeChange }),
  ]);
  document.body.append(fixture.nativeElement as HTMLElement);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return { onRangeChange, settle: () => fixture.whenStable() };
}

function cells(): HTMLElement[] {
  return [
    ...document.querySelectorAll<HTMLElement>('[data-adapttable-part="cell"]'),
  ];
}

function press(key: string, shiftKey = false): void {
  (document.activeElement as HTMLElement).dispatchEvent(
    new KeyboardEvent("keydown", { key, shiftKey, bubbles: true })
  );
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("cellNavigation() (unstyled Angular)", () => {
  it("turns the table into one tab stop whose cells the arrows move between", async () => {
    const { settle } = await mount();
    const table = document.querySelector('[data-adapttable-part="table"]')!;
    expect(table.getAttribute("role")).toBe("grid");
    const all = cells();
    expect(all.map((cell) => cell.getAttribute("tabindex"))).toEqual([
      "0",
      "-1",
      "-1",
      "-1",
      "-1",
      "-1",
    ]);
    all[0]!.focus();
    press("ArrowRight");
    await settle();
    expect(document.activeElement).toBe(cells()[1]);
    press("ArrowDown");
    await settle();
    expect(document.activeElement).toBe(cells()[3]);
  });

  it("selects a column from its header, and a sorting one with Ctrl held", async () => {
    const { settle, onRangeChange } = await mount();
    const headers = document.querySelectorAll<HTMLElement>(
      '[data-adapttable-part="header-cell"]'
    );
    const column = (from: number, to = from) => ({
      anchor: { row: 0, col: from },
      head: { row: 2, col: to },
    });
    headers[1]!.click();
    await settle();
    expect(onRangeChange).toHaveBeenLastCalledWith(column(1));
    onRangeChange.mockClear();
    headers[0]!.click();
    await settle();
    expect(onRangeChange).not.toHaveBeenCalled();
    headers[0]!.dispatchEvent(
      new MouseEvent("click", { bubbles: true, ctrlKey: true })
    );
    await settle();
    expect(onRangeChange).toHaveBeenLastCalledWith(column(1, 0));
  });
});
