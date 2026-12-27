import {
  ADAPTTABLE_URL_ADAPTER,
  createMemoryAdapter,
  provideAdaptTableFeatures,
} from "@adapttable/angular";
import { injectFilter, injectTableLink } from "@adapttable/angular/features";
import { filters } from "@adapttable/angular-unstyled/filters";
import { urlState } from "@adapttable/angular-unstyled/url-state";
import { ChangeDetectionStrategy, Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdaptDataTable } from "./dataTable";

interface Invoice {
  id: string;
  status: string;
}

const ROWS: Invoice[] = [
  { id: "1", status: "unpaid" },
  { id: "2", status: "paid" },
];

const COLUMNS = [
  { key: "status", header: "Status", accessor: (row: Invoice) => row.status },
];

const STATUS = {
  key: "status",
  type: "select" as const,
  label: "Status",
  placeholder: "Any status",
  external: true,
  options: [
    { value: "unpaid", label: "Unpaid" },
    { value: "paid", label: "Paid" },
  ],
};

const adapter = createMemoryAdapter();

@Component({
  imports: [AdaptDataTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <select
      data-host-status
      [value]="status.value() ?? ''"
      (change)="status.set($any($event.target).value)"
    >
      <option value="">Any</option>
      @for (option of status.options(); track option.value) {
        <option [value]="option.value">{{ option.label }}</option>
      }
    </select>
    <adapt-data-table
      [data]="rows"
      [columns]="columns"
      [rowKey]="rowKey"
      [features]="features"
    />
  `,
})
class Host {
  readonly link = injectTableLink<Invoice>();
  readonly status = injectFilter(this.link, "status");
  readonly rows = ROWS;
  readonly columns = COLUMNS;
  readonly rowKey = (row: Invoice) => row.id;
  readonly features = [filters([STATUS]), this.link.feature];
}

@Component({
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="rows"
      [columns]="columns"
      [rowKey]="rowKey"
      [features]="one"
    />
    <adapt-data-table
      [data]="rows"
      [columns]="columns"
      [rowKey]="rowKey"
      [features]="one"
    />
  `,
})
class TwoTables {
  readonly link = injectTableLink<Invoice>();
  readonly rows = ROWS;
  readonly columns = COLUMNS;
  readonly rowKey = (row: Invoice) => row.id;
  readonly one = [this.link.feature];
}

const asyncCalls = { count: 0 };
let resolveAsync = (_options: { value: string; label: string }[]): void => {
  throw new Error("the option loader has not started");
};
function loadStatuses(): Promise<{ value: string; label: string }[]> {
  asyncCalls.count += 1;
  return new Promise((done) => {
    resolveAsync = done;
  });
}

@Component({
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="rows"
      [columns]="columns"
      [rowKey]="rowKey"
      [features]="features"
    />
  `,
})
class AsyncAndRange {
  readonly link = injectTableLink<Invoice>();
  readonly status = injectFilter(this.link, "status");
  readonly budget = injectFilter(this.link, "budget");
  readonly rows = ROWS;
  readonly columns = COLUMNS;
  readonly rowKey = (row: Invoice) => row.id;
  readonly features = [
    filters([
      { ...STATUS, options: loadStatuses },
      { key: "budget", type: "numberRange", label: "Budget", external: true },
    ]),
    this.link.feature,
  ];
}

@Component({
  template: `<button type="button" (click)="status.set('unpaid')">set</button>`,
})
class Bare {
  readonly link = injectTableLink<Invoice>();
  readonly status = injectFilter(this.link, "status");
}

function ids(root: ParentNode): string[] {
  return [...root.querySelectorAll("[data-row-id]")].map(
    (row) => (row as HTMLElement).dataset.rowId ?? ""
  );
}

afterEach(() => {
  TestBed.resetTestingModule();
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("a host-drawn filter", () => {
  it("narrows the rows, writes the URL and follows a removed chip", async () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: ADAPTTABLE_URL_ADAPTER, useValue: adapter },
        provideAdaptTableFeatures(urlState()),
      ],
    });
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(ids(root)).toEqual(["1", "2"]);
    const select = root.querySelector("select")!;
    select.value = "unpaid";
    select.dispatchEvent(new Event("change"));
    await fixture.whenStable();
    expect(ids(root)).toEqual(["1"]);
    expect(adapter.getSearch()).toContain("f_status=unpaid");
    expect(
      root.querySelector("[data-adapttable-part='chips']")?.textContent
    ).toContain("Unpaid");
    root
      .querySelector<HTMLElement>("[data-adapttable-part='chip-remove']")
      ?.click();
    await fixture.whenStable();
    expect(ids(root)).toEqual(["1", "2"]);
    expect(select.value).toBe("");
  });

  it("describes its filter to the page's own control, and clears it", async () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: ADAPTTABLE_URL_ADAPTER, useValue: createMemoryAdapter() },
        provideAdaptTableFeatures(urlState()),
      ],
    });
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const { status } = fixture.componentInstance;
    expect(status.key()).toBe("status");
    expect(status.label()).toBe("Status");
    expect(status.type()).toBe("select");
    expect(status.placeholder()).toBe("Any status");
    expect(status.active()).toBe(false);

    status.set("paid");
    await fixture.whenStable();
    expect(status.active()).toBe(true);
    expect(ids(root)).toEqual(["2"]);

    status.clear();
    await fixture.whenStable();
    expect(status.active()).toBe(false);
    expect(ids(root)).toEqual(["1", "2"]);
  });

  it("loads async options once and sets the two ends of a range", async () => {
    const memory = createMemoryAdapter();
    TestBed.configureTestingModule({
      providers: [
        { provide: ADAPTTABLE_URL_ADAPTER, useValue: memory },
        provideAdaptTableFeatures(urlState()),
      ],
    });
    asyncCalls.count = 0;
    const fixture = TestBed.createComponent(AsyncAndRange);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const host = fixture.componentInstance;
    expect(host.status.ready()).toBe(true);
    expect(host.status.loadingOptions()).toBe(true);
    expect(host.status.options()).toEqual([]);
    resolveAsync([{ value: "unpaid", label: "Unpaid" }]);
    await fixture.whenStable();
    await fixture.whenStable();
    expect(host.status.loadingOptions()).toBe(false);
    expect(host.status.options().map((option) => option.value)).toEqual([
      "unpaid",
    ]);
    expect(asyncCalls.count).toBe(1);

    host.budget.range()?.setStart(10);
    host.budget.range()?.setEnd(20);
    await fixture.whenStable();
    expect(memory.getSearch()).toContain("f_budgetMin=10");
    expect(memory.getSearch()).toContain("f_budgetMax=20");
    host.budget.range()?.setStart(undefined);
    await fixture.whenStable();
    expect(memory.getSearch()).not.toContain("f_budgetMin=");
    expect(memory.getSearch()).toContain("f_budgetMax=20");
  });

  it("warns before the table is composed", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(Bare);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    (fixture.nativeElement as HTMLElement).querySelector("button")!.click();
    expect(
      warn.mock.calls.some((call) =>
        String(call[0]).includes("has not mounted")
      )
    ).toBe(true);
  });

  it("refuses to compose one link into two tables", () => {
    const fixture = TestBed.createComponent(TwoTables);
    expect(() => fixture.detectChanges()).toThrow(
      "tableLink: this link is already composed into another table"
    );
  });
});
