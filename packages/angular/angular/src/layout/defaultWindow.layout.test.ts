import {
  afterNextRender,
  Component,
  computed,
  signal,
  viewChild,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdaptDataTable } from "../../../adapter-angular-unstyled/src/dataTable";
import { views } from "../features/views";
import type { CustomLayoutRender } from "../features/viewsContract";

const load = vi.hoisted(() =>
  vi.fn(() => Promise.resolve({ id: "virtualize" }))
);
vi.mock("./windowLoader", () => ({
  virtualize: () => load(),
}));

const columns = [{ key: "id", accessor: (row: { id: string }) => row.id }];
const data = Array.from({ length: 100 }, (_, index) => ({
  id: String(index),
}));

describe("default window layout", () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it("windows painted cards on a desktop and leaves a replaced body direct", async () => {
    @Component({
      imports: [AdaptDataTable],
      template: `<ng-template #board />
        @if (ready()) {
          <adapt-data-table
            [data]="data"
            [columns]="columns"
            [rowKey]="rowKey"
            [urlSync]="false"
            [forceMobile]="true"
            paginationMode="infinite"
            [defaults]="defaults"
            [features]="features()"
          />
        }`,
    })
    class BoardHost {
      readonly data = data;
      readonly columns = columns;
      readonly rowKey = (row: { id: string }) => row.id;
      readonly defaults = { limit: data.length };
      readonly ready = signal(false);
      readonly board =
        viewChild.required<CustomLayoutRender<{ id: string }>>("board");
      readonly features = computed(() => [
        views({
          modes: [{ key: "board", label: "Board", render: this.board() }],
          defaultMode: "board",
        }),
      ]);

      constructor() {
        afterNextRender(() => {
          this.ready.set(true);
        });
      }
    }

    const board = TestBed.createComponent(BoardHost);
    board.autoDetectChanges();
    await board.whenStable();
    expect(load).not.toHaveBeenCalled();
    expect(
      (board.nativeElement as HTMLElement).querySelector(
        '[data-adapttable-part="view-body"]'
      )
    ).not.toBeNull();
    board.destroy();

    @Component({
      imports: [AdaptDataTable],
      template: `<adapt-data-table
        [data]="data"
        [columns]="columns"
        [rowKey]="rowKey"
        [urlSync]="false"
        [forceMobile]="false"
        paginationMode="infinite"
        [defaults]="defaults"
        [features]="features"
      />`,
    })
    class CardsHost {
      readonly data = data;
      readonly columns = columns;
      readonly rowKey = (row: { id: string }) => row.id;
      readonly defaults = { limit: data.length };
      readonly features = [views({ defaultMode: "cards" })];
    }

    const cards = TestBed.createComponent(CardsHost);
    cards.autoDetectChanges();
    await vi.waitFor(() => {
      expect(load).toHaveBeenCalledOnce();
    });
    cards.destroy();
  });
});
