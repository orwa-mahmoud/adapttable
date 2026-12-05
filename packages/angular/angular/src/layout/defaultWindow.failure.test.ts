import { resetDevWarnings } from "@adapttable/core/binding";
import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdaptDataTable } from "../../../adapter-angular-unstyled/src/dataTable";

const load = vi.hoisted(() =>
  vi.fn(() => Promise.reject(new Error("window failed")))
);
vi.mock("./windowLoader", () => ({
  virtualize: () => load(),
}));

const columns = [{ key: "id", accessor: (row: { id: string }) => row.id }];
const data = Array.from({ length: 100 }, (_, index) => ({
  id: String(index),
}));

function painted(root: ParentNode): Element[] {
  return [
    ...root.querySelectorAll(
      '[data-adapttable-part="row"], [data-adapttable-part="card"]'
    ),
  ];
}

describe("a failed window module", () => {
  afterEach(() => {
    resetDevWarnings();
    TestBed.resetTestingModule();
  });

  it("keeps every direct row, reports the stack once, and does not retry", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    @Component({
      imports: [AdaptDataTable],
      template: `<adapt-data-table
        [data]="data"
        [columns]="columns"
        [rowKey]="rowKey"
        [urlSync]="false"
        [forceMobile]="true"
        [paginationMode]="'infinite'"
        [defaults]="defaults"
      />`,
    })
    class Host {
      readonly data = data;
      readonly columns = columns;
      readonly rowKey = (row: { id: string }) => row.id;
      readonly defaults = { limit: data.length };
    }

    const first = TestBed.createComponent(Host);
    first.autoDetectChanges();
    await vi.waitFor(() => {
      expect(load).toHaveBeenCalledOnce();
    });
    expect(painted(first.nativeElement as HTMLElement)).toHaveLength(100);
    const windowWarnings = () =>
      warn.mock.calls
        .map((call) => String(call[0]))
        .filter((message) => message.includes("window failed"));
    expect(windowWarnings()).toHaveLength(1);
    expect(windowWarnings()[0]).toContain("Error: window failed");
    first.destroy();

    const second = TestBed.createComponent(Host);
    second.autoDetectChanges();
    await second.whenStable();
    expect(painted(second.nativeElement as HTMLElement)).toHaveLength(100);
    expect(load).toHaveBeenCalledOnce();
    expect(windowWarnings()).toHaveLength(1);
    second.destroy();
  });
});
