import {
  type ColumnDef,
  injectServerData,
  type QueryGroupRow,
  type TableSource,
} from "@adapttable/angular";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component, computed, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, vi } from "vitest";

import { type AngularKitUnderTest, checkboxIn, isChecked } from "../kit";

/**
 * The shared `serverGroups.test.ts` suite: groups a server answers with. Their
 * rows arrive inside them, and the answer holds no other rows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function serverGroupsTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const { bulkActions, cards, editing, grouping, selection } = kit.features;
  return collectConformanceTests(({ describe, it, afterEach }) => {
    interface Row {
      id: string;
      team: string;
      score: string;
    }
    const ADA: Row = { id: "ada", team: "Core", score: "3" };
    const BEA: Row = { id: "bea", team: "Core", score: "4" };
    const COLUMNS: ColumnDef<Row>[] = [
      { key: "id", header: "Name" },
      { key: "score", header: "Score", editable: true },
    ];

    const part = (name: string, root: ParentNode = document) =>
      root.querySelector<HTMLElement>(kitSelector(name));
    const rowOf = (id: string) =>
      document.querySelector<HTMLElement>(`[data-row-id="${id}"]`)!;

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [source]="source"
          [columns]="columns"
          [rowKey]="rowKey"
          [features]="features"
          [forceMobile]="phone()"
        />
      `,
    })
    class Grouped {
      readonly phone = signal(false);
      readonly loading = signal(false);
      readonly groups = signal<readonly QueryGroupRow<Row>[] | undefined>(
        undefined
      );
      private readonly page = injectServerData<Row>({
        rows: [],
        total: 250,
        loading: this.loading,
        supports: { grouping: true },
        urlSync: false,
      });
      readonly source = computed((): TableSource<Row> => ({
        ...this.page(),
        groups: this.groups(),
      }));
      readonly columns = COLUMNS;
      readonly rowKey = (row: Row) => row.id;
      readonly edited = vi.fn();
      readonly archived = vi.fn<(ids: string[]) => void>();
      readonly features = [
        cards(),
        grouping<Row>("team"),
        selection<Row>(),
        bulkActions([
          { key: "archive", label: "Archive", onClick: this.archived },
        ]),
        editing<Row>(this.edited),
      ];
    }

    async function mount(set: (host: Grouped) => void) {
      const fixture = TestBed.createComponent(Grouped);
      set(fixture.componentInstance);
      document.body.append(fixture.nativeElement as HTMLElement);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      return {
        host: fixture.componentInstance,
        settle: () => fixture.whenStable(),
      };
    }

    afterEach(() => {
      document.body.replaceChildren();
    });

    describe(`groups a server sends (${kit.name})`, () => {
      it.each([
        ["table", false],
        ["cards", true],
      ] as const)("draws groups that only count, on a %s", async (_, phone) => {
        await mount((host) => {
          host.phone.set(phone);
          host.groups.set([{ value: "Core", count: 250 }]);
        });
        expect(part("empty")).toBeNull();
        expect(document.body.textContent).toContain("Core");
        expect(part("group-count")?.textContent).toContain("250");
        // Its rows are still on the server, so there is none to select.
        expect(part("group-select")).toBeNull();
      });

      it("says nothing of missing groups while they load, then draws them", async () => {
        const warn = vi.spyOn(console, "warn").mockReturnValue(undefined);
        const { host, settle } = await mount((it) => {
          it.loading.set(true);
        });
        host.groups.set([{ value: "Core", count: 2, rows: [ADA, BEA] }]);
        host.loading.set(false);
        await settle();
        expect(part("group-count")?.textContent).toContain("2");
        expect(rowOf("bea")).not.toBeNull();
        expect(
          warn.mock.calls
            .flat()
            .filter((said) => String(said).includes("groupBy"))
        ).toEqual([]);
        warn.mockRestore();
      });

      it("selects the rows inside its groups, one and all", async () => {
        const { host, settle } = await mount((it) => {
          it.groups.set([{ value: "Core", count: 250, rows: [ADA, BEA] }]);
        });
        const archive = async () => {
          const button = [
            ...document.querySelectorAll<HTMLButtonElement>("button"),
          ].find((entry) => entry.textContent.trim() === "Archive")!;
          button.click();
          await settle();
          return host.archived.mock.lastCall?.[0];
        };
        checkboxIn(rowOf("bea")).click();
        await settle();
        expect(await archive()).toEqual(["bea"]);
        // The action done, its rows are no longer selected.
        expect(isChecked(checkboxIn(rowOf("bea")))).toBe(false);
        checkboxIn(part("selection-header")!).click();
        await settle();
        expect(new Set(await archive())).toEqual(new Set(["ada", "bea"]));
      });

      it("ticks a parent by the rows inside its nested groups", async () => {
        const { settle } = await mount((it) => {
          it.groups.set([
            {
              value: "Core",
              count: 250,
              groups: [{ value: "Active", count: 200, rows: [ADA, BEA] }],
            },
          ]);
        });
        checkboxIn(part("group-row")!).click();
        await settle();
        for (const id of ["ada", "bea"])
          expect(rowOf(id).getAttribute("aria-selected")).toBe("true");
        checkboxIn(rowOf("bea")).click();
        await settle();
        expect(isChecked(checkboxIn(part("group-row")!))).toBe(false);
      });

      it("edits a row that came inside its group", async () => {
        const { host, settle } = await mount((it) => {
          it.groups.set([{ value: "Core", count: 250, rows: [ADA, BEA] }]);
        });
        part("edit-cell-activate", rowOf("bea"))!.dispatchEvent(
          new MouseEvent("dblclick", { bubbles: true })
        );
        await settle();
        const editor = part("edit-cell-editor") as HTMLInputElement;
        editor.value = "9";
        editor.dispatchEvent(new Event("input", { bubbles: true }));
        editor.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
        );
        await settle();
        expect(host.edited).toHaveBeenCalledWith(BEA, "score", "9");
      });
    });
  });
}
