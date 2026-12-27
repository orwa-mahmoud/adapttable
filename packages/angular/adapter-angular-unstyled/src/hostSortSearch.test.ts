import {
  ADAPTTABLE_URL_ADAPTER,
  createMemoryAdapter,
  provideAdaptTableFeatures,
} from "@adapttable/angular";
import {
  injectSearch,
  injectSort,
  injectTableLink,
} from "@adapttable/angular/features";
import { urlState } from "@adapttable/angular-unstyled/url-state";
import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it } from "vitest";

import { AdaptDataTable } from "./dataTable";

interface Invoice {
  id: string;
  customer: string;
  date: string;
  amount: number;
}

const ROWS: Invoice[] = [
  { id: "1", customer: "Ada", date: "2024-01-10", amount: 30 },
  { id: "2", customer: "Grace", date: "2024-03-02", amount: 10 },
  { id: "3", customer: "Linus", date: "2024-02-20", amount: 20 },
];

const COLUMNS = [
  { key: "customer", header: "Customer" },
  { key: "date", header: "Date", sortable: true },
  { key: "amount", header: "Amount", sortable: true },
];

@Component({
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="rows"
      [columns]="columns"
      [rowKey]="rowKey"
      [searchable]="false"
      [features]="features"
    />
  `,
})
class Host {
  readonly link = injectTableLink<Invoice>();
  readonly sort = injectSort(this.link);
  readonly search = injectSearch(this.link, { debounceMs: 20 });
  readonly rows = ROWS;
  readonly columns = COLUMNS;
  readonly rowKey = (row: Invoice) => row.id;
  readonly features = [this.link.feature];
}

function ids(root: ParentNode): string[] {
  return [...root.querySelectorAll("[data-row-id]")].map(
    (row) => (row as HTMLElement).dataset.rowId ?? ""
  );
}

async function wait(ms: number): Promise<void> {
  await new Promise((done) => setTimeout(done, ms));
}

afterEach(() => {
  TestBed.resetTestingModule();
  document.body.innerHTML = "";
});

describe("host-drawn sort and search controls", () => {
  it("sort newest first and follow a header click", async () => {
    const adapter = createMemoryAdapter();
    TestBed.configureTestingModule({
      providers: [
        { provide: ADAPTTABLE_URL_ADAPTER, useValue: adapter },
        provideAdaptTableFeatures(urlState()),
      ],
    });
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const host = fixture.componentInstance;
    const root = fixture.nativeElement as HTMLElement;
    expect(host.sort.ready()).toBe(true);
    expect(host.sort.options().map((option) => option.value)).toEqual([
      "date",
      "amount",
    ]);
    host.sort.set("date", "desc");
    await fixture.whenStable();
    expect(ids(root)).toEqual(["2", "3", "1"]);
    expect(new URLSearchParams(adapter.getSearch()).get("sort")).toBe(
      "date:desc"
    );
    expect(host.sort.value()).toBe("date");
    expect(host.sort.direction()).toBe("desc");

    const amount = [
      ...root.querySelectorAll<HTMLElement>(
        "[data-adapttable-part='sort-button']"
      ),
    ].find((button) => button.textContent?.includes("Amount"));
    amount?.click();
    await fixture.whenStable();
    expect(host.sort.value()).toBe("amount");
    expect(host.sort.direction()).toBe("asc");
    host.sort.toggleDirection();
    await fixture.whenStable();
    expect(host.sort.direction()).toBe("desc");
    expect(ids(root)).toEqual(["1", "3", "2"]);

    host.sort.clear();
    await fixture.whenStable();
    expect(host.sort.value()).toBeUndefined();
    expect(host.sort.direction()).toBeUndefined();
    expect(ids(root)).toEqual(["1", "2", "3"]);
    expect(adapter.getSearch()).not.toContain("sortBy=");
  });

  it("search after the debounce, follow an outside change and clear at once", async () => {
    const adapter = createMemoryAdapter();
    TestBed.configureTestingModule({
      providers: [
        { provide: ADAPTTABLE_URL_ADAPTER, useValue: adapter },
        provideAdaptTableFeatures(urlState()),
      ],
    });
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const host = fixture.componentInstance;
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector("[data-adapttable-part='search']")).toBeNull();
    host.search.set("gra");
    expect(host.search.value()).toBe("gra");
    expect(ids(root)).toHaveLength(3);
    await wait(40);
    await fixture.whenStable();
    expect(ids(root)).toEqual(["2"]);
    expect(adapter.getSearch()).toContain("q=gra");

    host.link.current()?.query?.setSearch("lin");
    await fixture.whenStable();
    expect(host.search.value()).toBe("lin");
    expect(ids(root)).toEqual(["3"]);

    host.search.set("ada");
    host.search.clear();
    expect(host.search.value()).toBe("");
    await wait(40);
    await fixture.whenStable();
    expect(ids(root)).toHaveLength(3);
    expect(adapter.getSearch()).not.toContain("q=");
  });
});
