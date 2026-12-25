import {
  ADAPTTABLE_URL_ADAPTER,
  createMemoryAdapter,
  provideAdaptTableFeatures,
} from "@adapttable/angular";
import {
  injectPagination,
  injectTableLink,
} from "@adapttable/angular/features";
import { urlState } from "@adapttable/angular-unstyled/url-state";
import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdaptDataTable } from "./dataTable";

interface Invoice {
  id: string;
}

const ROWS: Invoice[] = Array.from({ length: 23 }, (_, index) => ({
  id: String(index + 1),
}));

@Component({
  imports: [AdaptDataTable],
  template: `
    <p data-range>
      {{ pager.fromIndex() }}–{{ pager.toIndex() }} of {{ pager.total() }}
    </p>
    <button type="button" (click)="pager.onPageChange(pager.page() + 1)">
      Next
    </button>
    <select (change)="pager.onLimitChange(+$any($event.target).value)">
      @for (size of pager.pageSizeOptions(); track size) {
        <option [value]="size">{{ size }}</option>
      }
    </select>
    <adapt-data-table
      [data]="rows"
      [columns]="columns"
      [rowKey]="rowKey"
      paginationMode="paged"
      [pager]="false"
      [forceMobile]="false"
      [defaults]="{ limit: 8 }"
      [features]="features"
    />
  `,
})
class Host {
  readonly link = injectTableLink<Invoice>();
  readonly pager = injectPagination(this.link);
  readonly rows = ROWS;
  readonly columns = [{ key: "id", header: "Id" }];
  readonly rowKey = (row: Invoice) => row.id;
  readonly features = [this.link.feature];
}

@Component({ template: "" })
class Bare {
  readonly pager = injectPagination(injectTableLink<Invoice>());
}

function ids(root: ParentNode): string[] {
  return [...root.querySelectorAll<HTMLElement>("[data-row-id]")].map(
    (row) => row.dataset.rowId ?? ""
  );
}

afterEach(() => {
  TestBed.resetTestingModule();
  document.body.innerHTML = "";
});

describe("a pager the page draws from the link's signals", () => {
  it("states the range, moves a page, stops at the last one and resizes", async () => {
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
    const { pager } = fixture.componentInstance;
    const range = () => root.querySelector("[data-range]")?.textContent?.trim();
    const next = root.querySelector("button")!;

    expect(pager.ready()).toBe(true);
    expect(pager.totalPages()).toBe(3);
    expect(range()).toBe("1–8 of 23");

    next.click();
    await fixture.whenStable();
    expect(range()).toBe("9–16 of 23");
    expect(ids(root)).toEqual(["9", "10", "11", "12", "13", "14", "15", "16"]);

    next.click();
    await fixture.whenStable();
    next.click();
    await fixture.whenStable();
    expect(pager.page()).toBe(3);
    expect(range()).toBe("17–23 of 23");

    // The table's own size stays on offer after another is picked.
    const select = root.querySelector("select")!;
    select.value = "10";
    select.dispatchEvent(new Event("change"));
    await fixture.whenStable();
    expect(pager.limit()).toBe(10);
    expect(pager.defaultLimit()).toBe(8);
    expect(pager.pageSizeOptions()).toEqual([8, 10, 25, 50, 100]);
    expect(ids(root)).toHaveLength(10);
  });

  it("reads as one empty page before its table mounts, and says so on use", () => {
    const warned = vi.spyOn(console, "warn").mockReturnValue(undefined);
    const { pager } = TestBed.createComponent(Bare).componentInstance;
    expect(pager.ready()).toBe(false);
    expect([pager.page(), pager.totalPages(), pager.fromIndex()]).toEqual([
      1, 1, 0,
    ]);
    pager.onPageChange(2);
    expect(String(warned.mock.calls[0]?.[0])).toContain("has not mounted");
  });
});
