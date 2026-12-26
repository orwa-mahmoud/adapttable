// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/** Live query inputs change the mounted kit while its data and features stay put. */
import {
  ADAPTTABLE_URL_ADAPTER,
  type ColumnDef,
  createMemoryAdapter,
  type PaginationMode,
  type TableQueryHandler,
  type UrlStateAdapter,
} from "@adapttable/angular";
import { urlState } from "@adapttable/ngx-bootstrap/url-state";
import { Component, computed, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { liveQueryInputsTests } from "../../angular/test/kit/suites/liveQueryInputs";
import { kit } from "../testing/kit";
import { ngxBootstrapPart } from "../testUtils";
import { AdaptDataTable } from "./dataTable";

for (const test of liveQueryInputsTests(kit)) it(test.name, test.run);

interface City {
  id: string;
  name: string;
}

const CITIES: City[] = Array.from({ length: 12 }, (_, index) => ({
  id: String(index + 1),
  name: `City ${String(index + 1).padStart(2, "0")}`,
}));

const COLUMNS: ColumnDef<City>[] = [
  { key: "name", sortable: true, accessor: (row) => row.name },
];

@Component({
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="rows"
      [columns]="columns"
      [rowKey]="rowKey"
      [features]="features()"
      [defaults]="defaults()"
      [paginationMode]="paginationMode()"
      [forceMobile]="mobile()"
      [onViewChange]="notified"
    />
  `,
})
class Host {
  readonly rows = CITIES;
  readonly columns = COLUMNS;
  readonly features = computed(() =>
    this.urlSync() ? [urlState({ key: this.urlKey })] : []
  );
  readonly rowKey = (row: City) => row.id;
  readonly defaults = signal({ limit: 2 });
  readonly paginationMode = signal<PaginationMode>("paged");
  readonly urlKey = signal("table");
  readonly urlSync = signal(true);
  readonly mobile = signal(false);
  readonly notified = vi.fn<TableQueryHandler>();
}

async function mount(
  adapter: UrlStateAdapter,
  mobile: boolean,
  configure?: (host: Host) => void
) {
  TestBed.configureTestingModule({
    providers: [{ provide: ADAPTTABLE_URL_ADAPTER, useValue: adapter }],
  });
  const fixture = TestBed.createComponent(Host);
  const host = fixture.componentInstance;
  host.mobile.set(mobile);
  configure?.(host);
  const element = fixture.nativeElement as HTMLElement;
  document.body.append(element);
  fixture.autoDetectChanges();
  const settle = async () => {
    await fixture.whenStable();
    await Promise.resolve();
    await fixture.whenStable();
  };
  await settle();
  const part = <T extends HTMLElement = HTMLElement>(name: string) =>
    element.querySelector<T>(ngxBootstrapPart(name));
  const names = () =>
    [
      ...element.querySelectorAll(
        `[data-adapttable-part="${mobile ? "card-value" : "row"}"]`
      ),
    ].map((row) => row.textContent?.trim());
  return { fixture, host, element, settle, part, names };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe.each([
  { layout: "desktop rows", mobile: false },
  { layout: "mobile cards", mobile: true },
])("the unstyled table's live query inputs in $layout", ({ mobile }) => {
  it("adopts a changed default limit until the reader chooses a page size", async () => {
    const adapter = createMemoryAdapter("foreign=kept");
    const { host, part, names, settle } = await mount(adapter, mobile);
    expect(names()).toEqual(["City 01", "City 02"]);

    host.defaults.set({ limit: 3 });
    await settle();
    expect(names()).toEqual(["City 01", "City 02", "City 03"]);
    expect(part<HTMLSelectElement>("rows-per-page")?.value).toBe("3");
    expect(adapter.getSearch()).toBe("foreign=kept");

    const select = part<HTMLSelectElement>("rows-per-page")!;
    select.value = "10";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(names()).toEqual(CITIES.slice(0, 10).map((city) => city.name));
    expect(host.notified.mock.calls.at(-1)?.[0]).toMatchObject({
      page: 1,
      limit: 10,
    });
    const chosen = new URLSearchParams(adapter.getSearch());
    expect(chosen.get("table.limit")).toBe("10");
    expect(chosen.get("foreign")).toBe("kept");

    host.defaults.set({ limit: 1 });
    await settle();
    expect(names()).toEqual(CITIES.slice(0, 10).map((city) => city.name));
    expect(part<HTMLSelectElement>("rows-per-page")?.value).toBe("10");
    expect(new URLSearchParams(adapter.getSearch()).get("table.limit")).toBe(
      "10"
    );
  });

  it("switches paged and infinite windows while retaining search and sort, keeping loaded pages out of the URL", async () => {
    const initial =
      "table.q=City&table.sortBy=name&table.sortDir=desc&table.page=2&table.limit=2&foreign=kept";
    const adapter = createMemoryAdapter(initial);
    const setSearch = vi.spyOn(adapter, "setSearch");
    const { host, part, names, settle } = await mount(adapter, mobile);
    expect(setSearch).not.toHaveBeenCalled();
    expect(names()).toEqual(["City 10", "City 09"]);
    expect(part("pager")?.textContent).toContain("Page 2 of 6");
    expect(part("load-more-button")).toBeNull();

    host.paginationMode.set("infinite");
    await settle();
    expect(names()).toEqual(["City 12", "City 11", "City 10", "City 09"]);
    expect(part("pager")).toBeNull();
    expect(adapter.getSearch()).toBe(initial);
    expect(setSearch).not.toHaveBeenCalled();
    part("load-more-button")!.click();
    await settle();
    expect(names()).toEqual([
      "City 12",
      "City 11",
      "City 10",
      "City 09",
      "City 08",
      "City 07",
    ]);
    expect(host.notified.mock.calls.at(-1)?.[0]).toMatchObject({
      page: 3,
      limit: 2,
      search: "City",
      sortLevels: [{ key: "name", dir: "desc" }],
    });

    // Infinite scroll wrote no page: paged resumes from the URL's page.
    const afterLoad = new URLSearchParams(adapter.getSearch());
    expect(afterLoad.get("table.page")).toBe("2");
    expect(afterLoad.get("table.limit")).toBe("2");
    host.paginationMode.set("paged");
    await settle();
    expect(names()).toEqual(["City 10", "City 09"]);
    expect(part("pager")?.textContent).toContain("Page 2 of 6");
    expect(part("load-more-button")).toBeNull();
    const current = new URLSearchParams(adapter.getSearch());
    expect(current.get("table.page")).toBe("2");
    expect(current.get("table.q")).toBe("City");
    expect(current.get("table.sortBy")).toBe("name");
    expect(current.get("table.sortDir")).toBe("desc");
    expect(current.get("foreign")).toBe("kept");
  });
});
