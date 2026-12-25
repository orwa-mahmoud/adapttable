import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it } from "vitest";

import { cards } from "../../../adapter-angular-unstyled/cards";
import { AdaptDataTable } from "../../../adapter-angular-unstyled/src/dataTable";
import { provideAdaptTableFeatures } from "../featureHost";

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
      [features]="features"
    />`,
  })
  class Host {
    readonly data = data;
    readonly columns = columns;
    readonly rowKey = (row: { id: string }) => row.id;
    readonly forceMobile = options.forceMobile;
    readonly paginationMode = options.paginationMode;
    readonly defaults = { limit: options.count };
    readonly features = [cards()];
  }

  const fixture = TestBed.createComponent(Host);
  fixture.autoDetectChanges();
  return fixture;
}

describe("default window row count", () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it("paints a long phone table, a short phone page, a paged table, and a desktop table", async () => {
    const phone = mount({
      count: 100,
      forceMobile: true,
      paginationMode: "infinite",
    });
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
    await phone.whenStable();
    await short.whenStable();
    await paged.whenStable();
    await desktop.whenStable();
    expect(
      (phone.nativeElement as HTMLElement).querySelectorAll(
        '[data-adapttable-part="card"]'
      )
    ).toHaveLength(100);
    expect(
      (short.nativeElement as HTMLElement).querySelectorAll(
        '[data-adapttable-part="row"], [data-adapttable-part="card"]'
      )
    ).toHaveLength(10);
    phone.destroy();
    short.destroy();
    paged.destroy();
    desktop.destroy();
  });

  it("paints every phone card when virtualize(false) is the choice", async () => {
    TestBed.configureTestingModule({
      providers: [
        provideAdaptTableFeatures({
          id: "virtualize",
          apply: () => ({ virtualize: false }),
        }),
      ],
    });
    const fixture = mount({
      count: 500,
      forceMobile: true,
      paginationMode: "infinite",
    });
    await fixture.whenStable();
    expect(
      (fixture.nativeElement as HTMLElement).querySelectorAll(
        '[data-adapttable-part="card"]'
      )
    ).toHaveLength(500);
    fixture.destroy();
  });
});
