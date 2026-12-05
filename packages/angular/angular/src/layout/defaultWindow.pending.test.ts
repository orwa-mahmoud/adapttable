import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, expect, it, vi } from "vitest";

import { AdaptDataTable } from "../../../adapter-angular-unstyled/src/dataTable";

const calls = vi.hoisted(() => vi.fn());
const gate = vi.hoisted(() => {
  interface LoadedWindow {
    id: string;
    apply: () => { virtualize: boolean };
  }
  let finish: (feature: LoadedWindow) => void = (_feature) => undefined;
  const promise = new Promise<LoadedWindow>((resolve) => {
    finish = resolve;
  });
  return {
    promise,
    finish: () =>
      finish({
        id: "virtualize",
        apply: () => ({ virtualize: true }),
      }),
  };
});
vi.mock("./windowLoader", () => ({
  virtualize: () => {
    calls();
    return gate.promise;
  },
}));

const columns = [{ key: "id", accessor: (row: { id: string }) => row.id }];
const rows = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ id: String(index) }));

function ids(root: ParentNode): string[] {
  return [
    ...root.querySelectorAll(
      '[data-adapttable-part="row"], [data-adapttable-part="card"]'
    ),
  ].map((row) => row.getAttribute("data-row-id") ?? "");
}

describe("a slow window module", () => {
  it("keeps the direct rows until the module resolves, and drops it when the count falls", async () => {
    @Component({
      imports: [AdaptDataTable],
      template: `<adapt-data-table
        [data]="data()"
        [columns]="columns"
        [rowKey]="rowKey"
        [urlSync]="false"
        [forceMobile]="true"
        [paginationMode]="'infinite'"
        [defaults]="defaults()"
      />`,
    })
    class Host {
      readonly data = signal(rows(100));
      readonly columns = columns;
      readonly rowKey = (row: { id: string }) => row.id;
      readonly defaults = signal({ limit: 100 });
    }

    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    await vi.waitFor(() => {
      expect(calls).toHaveBeenCalled();
    });
    expect(ids(fixture.nativeElement as HTMLElement)).toHaveLength(100);
    fixture.componentInstance.data.set(rows(10));
    fixture.componentInstance.defaults.set({ limit: 10 });
    fixture.detectChanges();
    gate.finish();
    await fixture.whenStable();
    expect(ids(fixture.nativeElement as HTMLElement)).toEqual(
      rows(10).map((row) => row.id)
    );
    fixture.destroy();
  });
});
