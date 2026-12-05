import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it } from "vitest";

import { AdaptDataTable } from "../../../adapter-angular-unstyled/src/dataTable";
import { grouping } from "../features/grouping";
import { tree } from "../features/tree";

interface Row {
  readonly id: string;
  readonly team: string;
}

const columns = [
  { key: "id", accessor: (row: Row) => row.id },
  { key: "team", accessor: (row: Row) => row.team },
];
const data = Array.from({ length: 100 }, (_, index) => ({
  id: String(index),
  team: "A",
}));

function painted(root: ParentNode): Element[] {
  return [
    ...root.querySelectorAll(
      '[data-adapttable-part="row"], [data-adapttable-part="card"], [data-adapttable-part="group-row"]'
    ),
  ];
}

describe("a grouped or tree table", () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it("stays direct on a phone instead of windowing the raw row count", async () => {
    @Component({
      imports: [AdaptDataTable],
      template: `<adapt-data-table
        [data]="data"
        [columns]="columns"
        [rowKey]="rowKey"
        [urlSync]="false"
        [forceMobile]="true"
        paginationMode="infinite"
        [defaults]="defaults"
        [features]="features"
      />`,
    })
    class GroupedHost {
      readonly data = data;
      readonly columns = columns;
      readonly rowKey = (row: Row) => row.id;
      readonly defaults = { limit: data.length };
      readonly features = [grouping<Row>("team")];
    }

    const grouped = TestBed.createComponent(GroupedHost);
    grouped.autoDetectChanges();
    await grouped.whenStable();
    expect(painted(grouped.nativeElement as HTMLElement).length).toBeGreaterThan(
      10
    );
    grouped.destroy();

    @Component({
      imports: [AdaptDataTable],
      template: `<adapt-data-table
        [data]="data"
        [columns]="columns"
        [rowKey]="rowKey"
        [urlSync]="false"
        [forceMobile]="true"
        paginationMode="infinite"
        [defaults]="defaults"
        [features]="features"
      />`,
    })
    class TreeHost {
      readonly data = data;
      readonly columns = columns;
      readonly rowKey = (row: Row) => row.id;
      readonly defaults = { limit: data.length };
      readonly features = [tree<Row>({ getParentId: () => undefined })];
    }

    const nested = TestBed.createComponent(TreeHost);
    nested.autoDetectChanges();
    await nested.whenStable();
    expect(painted(nested.nativeElement as HTMLElement).length).toBeGreaterThan(
      10
    );
    nested.destroy();
  });
});
