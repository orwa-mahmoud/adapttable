/**
 * A computed column in a table: one value behind its text and its order.
 */
import { AdaptDataTable } from "@adapttable/angular-unstyled";
import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, expect, it } from "vitest";

import { computedColumn } from "./computed";

interface Line {
  id: string;
  price: number;
  count: number;
}

const LINES: Line[] = [
  { id: "a", price: 9, count: 2 },
  { id: "b", price: 2, count: 50 },
  { id: "c", price: 5, count: 1 },
];

@Component({
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="lines"
      [columns]="columns"
      [rowKey]="rowKey"
      [urlSync]="false"
      [forceMobile]="false"
      [defaults]="{ sortLevels: [{ key: 'total', dir: 'asc' }] }"
    />
  `,
})
class Host {
  readonly lines = LINES;
  readonly rowKey = (line: Line) => line.id;
  readonly columns = [
    computedColumn<Line, number>({
      key: "total",
      deps: (line) => [line.price, line.count],
      value: (line) => line.price * line.count,
      format: (total) => `€${String(total)}`,
      column: { sortable: true },
    }),
  ];
}

afterEach(() => {
  document.body.replaceChildren();
});

it("shows its own words and sorts by the number behind them", async () => {
  const fixture = TestBed.createComponent(Host);
  const root = fixture.nativeElement as HTMLElement;
  document.body.append(root);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  expect(root.querySelector("thead")?.textContent).toContain("Total");
  // As text, €100 would come before €18.
  expect(
    [...root.querySelectorAll("[data-row-id]")].map((row) =>
      row.textContent.trim()
    )
  ).toEqual(["€5", "€18", "€100"]);
});
