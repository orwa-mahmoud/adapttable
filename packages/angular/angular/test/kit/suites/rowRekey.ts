import {
  type AdaptTableFeature,
  applyRowPatches,
  type CellEditHandler,
  type ColumnDef,
  injectFrontendData,
  injectServerData,
  rekeyRow,
  type RowPinState,
} from "@adapttable/angular";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component, input, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, vi } from "vitest";

import type { AngularKitUnderTest } from "../kit";

/**
 * The shared `rowRekey.test.ts` suite: a rekey moves what the table keeps by
 * row id in every Angular kit.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function rowRekeyTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const {
    cellNavigation,
    editHistory,
    editing,
    rowDetail,
    rowPinning,
    selection,
    tree,
    undoRedoButtons,
  } = kit.features;
  return collectConformanceTests(({ describe, it, afterEach }) => {
    interface Person {
      readonly id: string;
      readonly name: string;
    }

    const PEOPLE: readonly Person[] = [
      { id: "1", name: "Ada" },
      { id: "2", name: "Grace" },
    ];
    const rowKey = (row: Person): string => row.id;
    const COLUMNS: ColumnDef<Person>[] = [
      { key: "name", accessor: (row) => row.name, editable: true },
    ];
    const rekeyed = applyRowPatches(
      PEOPLE,
      [rekeyRow<Person>("1", { id: "1b" })],
      rowKey
    );

    let onCellEdit: CellEditHandler<Person> | undefined;
    /** What a table over a source starts with selected. */
    let selectedFirst: readonly string[] = ["1"];

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [data]="rows()"
          [columns]="columns"
          [rowKey]="rowKey"
          [urlSync]="false"
          [features]="features"
        />
      `,
    })
    class Host {
      readonly rows = signal<readonly Person[]>(PEOPLE);
      readonly columns = COLUMNS;
      readonly rowKey = rowKey;
      readonly selectedIds = signal<readonly string[]>(["1"]);
      readonly onSelectionChange = vi.fn((ids: string[]) => {
        this.selectedIds.set(ids);
      });
      readonly pinnedRowIds = signal<RowPinState>({ top: ["1"], bottom: [] });
      readonly onPinnedRowIdsChange = vi.fn((next: RowPinState) => {
        this.pinnedRowIds.set(next);
      });
      readonly features = [
        selection({
          selectedIds: this.selectedIds,
          onSelectionChange: (ids: string[]) => {
            this.onSelectionChange(ids);
          },
        }),
        rowPinning({
          pinnedRowIds: this.pinnedRowIds,
          onPinnedRowIdsChange: this.onPinnedRowIdsChange,
        }),
        editing<Person>((row, key, value) => onCellEdit?.(row, key, value)),
        editHistory(),
        undoRedoButtons(),
      ];
    }

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [data]="rows()"
          [columns]="columns"
          [rowKey]="rowKey"
          [urlSync]="false"
          [features]="features"
        />
      `,
    })
    class GridHost {
      readonly rows = signal<readonly Person[]>(PEOPLE);
      readonly columns = COLUMNS;
      readonly rowKey = rowKey;
      readonly features = [cellNavigation()];
    }

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [source]="source()"
          [columns]="columns"
          [rowKey]="rowKey"
          [urlSync]="false"
          [features]="features"
        />
      `,
    })
    class SourceHost {
      readonly rows = signal<readonly Person[]>(PEOPLE);
      readonly columns = COLUMNS;
      readonly rowKey = rowKey;
      readonly server = injectServerData<Person>({
        rows: this.rows,
        total: PEOPLE.length,
        urlSync: false,
        onQueryChange: () => undefined,
      });
      readonly endless = injectServerData<Person>({
        rows: this.rows,
        total: PEOPLE.length,
        urlSync: false,
        paginationMode: "infinite",
        defaults: { limit: 1 },
        onQueryChange: () => undefined,
      });
      readonly memory = injectFrontendData<Person>({
        data: this.rows,
        columns: COLUMNS,
        urlSync: false,
        defaults: { sortLevels: [{ key: "name", dir: "asc" }], limit: 1 },
      });
      readonly source = signal(this.server);
      readonly onSelectionChange = vi.fn();
      readonly onPinnedRowIdsChange = vi.fn();
      readonly features = [
        selection({
          defaultSelectedIds: selectedFirst,
          onSelectionChange: this.onSelectionChange,
        }),
        rowPinning({
          pinnedRowIds: { top: ["1"], bottom: [] },
          onPinnedRowIdsChange: this.onPinnedRowIdsChange,
        }),
      ];
    }

    @Component({ template: `<p class="notes">Notes on {{ row().name }}</p>` })
    class Notes {
      readonly row = input.required<Person>();
    }

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [data]="rows()"
          [columns]="columns"
          [rowKey]="rowKey"
          [urlSync]="false"
          [forceMobile]="false"
          [features]="features()"
        />
      `,
    })
    class OpenHost {
      readonly rows = signal<readonly Person[]>(PEOPLE);
      readonly columns = COLUMNS;
      readonly rowKey = rowKey;
      readonly features = input<readonly AdaptTableFeature[]>([]);
    }

    /** A table whose first row is open, before and after its new id. */
    async function openThenRekey(features: readonly AdaptTableFeature[]) {
      const fixture = TestBed.createComponent(OpenHost);
      fixture.componentRef.setInput("features", features);
      document.body.append(fixture.nativeElement as HTMLElement);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      return async () => {
        fixture.componentInstance.rows.set(rekeyed);
        await fixture.whenStable();
      };
    }

    async function mount() {
      const fixture = TestBed.createComponent(Host);
      document.body.append(fixture.nativeElement as HTMLElement);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      return {
        host: fixture.componentInstance,
        settle: async () => {
          fixture.detectChanges();
          await fixture.whenStable();
        },
      };
    }

    afterEach(() => {
      onCellEdit = undefined;
      selectedFirst = ["1"];
      document.body.replaceChildren();
    });

    describe("a rekeyed row", () => {
      it("keeps the reader's focus on its cell", async () => {
        const fixture = TestBed.createComponent(GridHost);
        document.body.append(fixture.nativeElement as HTMLElement);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        const cell = (): HTMLElement | null =>
          document.querySelector<HTMLElement>('[data-grid-cell="0:0"]');
        cell()!.focus();
        await fixture.whenStable();
        fixture.componentInstance.rows.set(rekeyed);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(document.activeElement).toBe(cell());
        expect(document.activeElement).not.toBe(document.body);
      });

      it.each(["server", "memory"] as const)(
        "keeps its selection and its pin in a table over a %s source",
        async (kind) => {
          const fixture = TestBed.createComponent(SourceHost);
          const host = fixture.componentInstance;
          host.source.set(host[kind]);
          document.body.append(fixture.nativeElement as HTMLElement);
          fixture.autoDetectChanges();
          await fixture.whenStable();
          host.rows.set(rekeyed);
          await fixture.whenStable();
          expect(host.onSelectionChange).toHaveBeenLastCalledWith(["1b"]);
          expect(host.onPinnedRowIdsChange).toHaveBeenLastCalledWith({
            top: ["1b"],
            bottom: [],
          });
          expect(
            document
              .querySelector(`${kitSelector("row")}[data-row-id="1b"]`)
              ?.getAttribute("aria-selected")
          ).toBe("true");
        }
      );

      it("keeps its selection on the last page of an endless server list", async () => {
        selectedFirst = ["2"];
        const [first, second] = PEOPLE;
        const fixture = TestBed.createComponent(SourceHost);
        const host = fixture.componentInstance;
        host.rows.set([first!]);
        host.source.set(host.endless);
        document.body.append(fixture.nativeElement as HTMLElement);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        host.endless().fetchNextPage();
        await fixture.whenStable();
        const page = [second!];
        host.rows.set(page);
        await fixture.whenStable();
        expect(host.endless().rows.map((row) => row.id)).toEqual(["1", "2"]);
        host.rows.set(
          applyRowPatches(page, [rekeyRow<Person>("2", { id: "2b" })], rowKey)
        );
        await fixture.whenStable();
        expect(host.endless().rows.map((row) => row.id)).toEqual(["1", "2b"]);
        expect(host.onSelectionChange).toHaveBeenLastCalledWith(["2b"]);
      });

      it("keeps its detail open, and tells the host its new id", async () => {
        const onExpandedRowIdsChange = vi.fn();
        const rekey = await openThenRekey([
          rowDetail<Person>(Notes, {
            defaultExpandedRowIds: ["1"],
            onExpandedRowIdsChange,
          }),
        ]);
        expect(document.querySelectorAll(".notes")).toHaveLength(1);
        await rekey();
        expect(document.querySelector(".notes")?.textContent).toBe(
          "Notes on Ada"
        );
        expect(onExpandedRowIdsChange.mock.calls).toEqual([[["1b"]]]);
      });

      it("keeps its branch open in a tree", async () => {
        const child: Person = { id: "11", name: "Linus" };
        const rekey = await openThenRekey([
          tree<Person>({
            getChildren: (row) => (row.name === "Ada" ? [child] : undefined),
            defaultExpandedIds: ["1"],
          }),
        ]);
        const names = () =>
          [...document.querySelectorAll<HTMLElement>("tr[data-row-id]")].map(
            (row) => row.dataset.rowId
          );
        expect(names()).toEqual(["1", "11", "2"]);
        await rekey();
        expect(names()).toEqual(["1b", "11", "2"]);
      });

      it("asks the host to move its selection and its pin", async () => {
        const { host, settle } = await mount();
        host.rows.set(rekeyed);
        await settle();
        expect(host.onSelectionChange).toHaveBeenLastCalledWith(["1b"]);
        expect(host.onPinnedRowIdsChange).toHaveBeenLastCalledWith({
          top: ["1b"],
          bottom: [],
        });
      });

      it("keeps an open editor and its draft, and saves against the new row", async () => {
        const saved = vi.fn();
        onCellEdit = saved as CellEditHandler<Person>;
        const { host, settle } = await mount();
        document
          .querySelector<HTMLElement>(kitSelector("edit-cell-activate"))!
          .dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        await settle();
        const input = document.querySelector<HTMLInputElement>(
          kitSelector("edit-cell-editor")
        )!;
        input.value = "Typed";
        input.dispatchEvent(new Event("input"));
        await settle();
        host.rows.set(rekeyed);
        await settle();
        const kept = document.querySelector<HTMLInputElement>(
          kitSelector("edit-cell-editor")
        );
        expect(kept?.value).toBe("Typed");
        kept!.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
        );
        await settle();
        expect(saved).toHaveBeenCalledExactlyOnceWith(
          rekeyed[0],
          "name",
          "Typed"
        );
      });

      it("undoes an earlier edit against the new row", async () => {
        const saved = vi.fn();
        onCellEdit = saved as CellEditHandler<Person>;
        const { host, settle } = await mount();
        document
          .querySelector<HTMLElement>(kitSelector("edit-cell-activate"))!
          .dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        await settle();
        const input = document.querySelector<HTMLInputElement>(
          kitSelector("edit-cell-editor")
        )!;
        input.value = "Typed";
        input.dispatchEvent(new Event("input"));
        input.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
        );
        await settle();
        host.rows.set(rekeyed);
        await settle();
        document
          .querySelector<HTMLButtonElement>(kitSelector("undo-button"))!
          .click();
        await settle();
        expect(saved).toHaveBeenLastCalledWith(rekeyed[0], "name", "Ada");
      });
    });
  });
}
