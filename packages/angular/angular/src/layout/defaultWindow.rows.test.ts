import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdaptDataTable } from "../../../adapter-angular-unstyled/src/dataTable";
import { provideAdaptTableFeatures } from "../featureHost";

const load = vi.hoisted(() =>
  vi.fn(() => Promise.resolve({ id: "virtualize" }))
);
vi.mock("./windowLoader", () => ({
  virtualize: () => load(),
}));

const columns = [{ key: "id", accessor: (row: { id: string }) => row.id }];

function rows(count: number) {
  return Array.from({ length: count }, (_, index) => ({ id: String(index) }));
}

function mount(options: {
  readonly count: number;
  readonly forceMobile: boolean;
  readonly paginationMode: "infinite" | "paged";
  readonly total?: number;
}) {
  const data = rows(options.count);

  @Component({
    host: {
      "data-window-case": `${options.paginationMode}-${String(options.forceMobile)}-${String(options.count)}`,
    },
    imports: [AdaptDataTable],
    template: `<adapt-data-table
      [data]="data"
      [columns]="columns"
      [rowKey]="rowKey"
      [urlSync]="false"
      [forceMobile]="forceMobile"
      [paginationMode]="paginationMode"
      [defaults]="defaults"
    />`,
  })
  class Host {
    readonly data = data;
    readonly columns = columns;
    readonly rowKey = (row: { id: string }) => row.id;
    readonly forceMobile = options.forceMobile;
    readonly paginationMode = options.paginationMode;
    readonly defaults = { limit: options.count };
  }

  const fixture = TestBed.createComponent(Host);
  fixture.autoDetectChanges();
  return fixture;
}

describe("default window row count", () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it("does not load for a short phone page, a paged table, or a desktop table", async () => {
    const short = mount({
      count: 10,
      forceMobile: true,
      paginationMode: "infinite",
    });
    const paged = mount({
      count: 500,
      forceMobile: true,
      paginationMode: "paged",
    });
    const desktop = mount({
      count: 500,
      forceMobile: false,
      paginationMode: "infinite",
    });
    await short.whenStable();
    await paged.whenStable();
    await desktop.whenStable();
    expect(load).not.toHaveBeenCalled();
    expect(
      (short.nativeElement as HTMLElement).querySelectorAll(
        '[data-adapttable-part="row"], [data-adapttable-part="card"]'
      )
    ).toHaveLength(10);
    short.destroy();
    paged.destroy();
    desktop.destroy();
  });

  it("does not load when a provided virtualize(false) is the choice", async () => {
    load.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideAdaptTableFeatures({
          id: "virtualize",
          apply: () => ({ virtualize: false }),
        }),
      ],
    });
    const fixture = mount({
      count: 100,
      forceMobile: true,
      paginationMode: "infinite",
    });
    await fixture.whenStable();
    expect(load).not.toHaveBeenCalled();
    expect(
      (fixture.nativeElement as HTMLElement).querySelectorAll(
        '[data-adapttable-part="card"]'
      )
    ).toHaveLength(100);
    fixture.destroy();
  });
});
