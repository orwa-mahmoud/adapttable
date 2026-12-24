/**
 * The bar over a background refresh: a plain line first, then Taiga's own.
 */
import { type ColumnDef, injectServerData } from "@adapttable/angular";
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdaptDataTable } from "./dataTable";

interface City {
  id: string;
  name: string;
}

@Component({
  imports: [AdaptDataTable],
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
const kitTable = AdaptDataTable.prototype as unknown as {
  loadRefreshBar: () => Promise<unknown>;
};

const shownBar = () =>
  document.querySelector<HTMLElement>(
    '[data-adapttable-part="refresh-indicator"]'
  );
const isLibraryBar = (bar: HTMLElement | null) =>
  bar?.hasAttribute("tuiProgressBar") === true;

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
