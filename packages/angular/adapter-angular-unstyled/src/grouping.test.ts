/**
 * Grouping through the unstyled table — headers with counts and subtotals,
 * collapsing, dragging a column into the panel, and a windowed grouped body.
 */
import {
  type AdaptTableFeature,
  type ColumnDef,
  injectFrontendData,
} from "@adapttable/angular";
import { grouping } from "@adapttable/angular-unstyled/grouping";
import { selection } from "@adapttable/angular-unstyled/selection";
import { Component, computed, input } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it } from "vitest";

import { groupingTests } from "../../angular/test/kit/suites/grouping";
import { kit } from "../testing/kit";
import { AdaptDataTable } from "./dataTable";

for (const test of groupingTests(kit)) it(test.name, test.run);

interface Task {
  id: string;
  title: string;
  team: string;
  points: number;
}

const ROWS: Task[] = [
  { id: "1", title: "Ship", team: "Core", points: 3 },
  { id: "2", title: "Test", team: "Web", points: 5 },
  { id: "3", title: "Plan", team: "Core", points: 2 },
  { id: "4", title: "Fix", team: "Core", points: 4 },
  { id: "5", title: "Demo", team: "Web", points: 1 },
];

const COLS: ColumnDef<Task>[] = [
  { key: "title", header: "Title", accessor: (r) => r.title },
  { key: "team", header: "Team", accessor: (r) => r.team },
  { key: "points", header: "Points", accessor: (r) => r.points },
];

@Component({
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="data()"
      [columns]="columns"
      [rowKey]="rowKey"
      [forceMobile]="mobile()"
      [dir]="direction()"
      [paginationMode]="paginationMode()"
      [maxHeight]="maxHeight()"
      [features]="shownFeatures()"
    />
  `,
})
class Host {
  readonly features = input<readonly AdaptTableFeature[]>([]);
  readonly data = input<readonly Task[]>(ROWS);
  readonly mobile = input<boolean | undefined>(undefined);
  readonly direction = input<"ltr" | "rtl">("ltr");
  readonly paginationMode = input<"paged" | "infinite">("paged");
  readonly maxHeight = input<number | undefined>(undefined);
  readonly selectable = input(false);
  readonly shownFeatures = computed(() =>
    this.selectable() ? [selection(), ...this.features()] : this.features()
  );
  readonly columns = COLS;
  readonly rowKey = (row: Task) => row.id;
}

async function mount(
  features: readonly AdaptTableFeature[],
  inputs: Partial<{
    data: readonly Task[];
    mobile: boolean;
    direction: "ltr" | "rtl";
    paginationMode: "paged" | "infinite";
    maxHeight: number;
    selectable: boolean;
  }> = {}
) {
  const fixture = TestBed.createComponent(Host);
  fixture.componentRef.setInput("features", features);
  for (const [name, value] of Object.entries(inputs)) {
    fixture.componentRef.setInput(name, value);
  }
  document.body.append(fixture.nativeElement as HTMLElement);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return () => fixture.whenStable();
}

function all(name: string, root: ParentNode = document): HTMLElement[] {
  return [
    ...root.querySelectorAll<HTMLElement>(`[data-adapttable-part="${name}"]`),
  ];
}

afterEach(() => {
  document.body.replaceChildren();
  document.body.removeAttribute("dir");
});

describe("grouping (unstyled Angular)", () => {
  it.each([false, true])(
    "leaves the group count's strength to the app's color (phone: %s)",
    async (mobile) => {
      await mount([grouping("team")], { mobile });
      const counts = all("group-count");
      expect(counts).toHaveLength(2);
      for (const count of counts) expect(count.style.opacity).toBe("");
    }
  );

  it("names the groups of a source of the host's own in the table's locale", async () => {
    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [source]="source"
          [columns]="columns"
          [rowKey]="rowKey"
          [forceMobile]="false"
          locale="ar"
          [features]="features"
        />
      `,
    })
    class Localized {
      readonly columns: ColumnDef<{ id: string }>[] = [
        { key: "title", header: "Title" },
        { key: "team", header: "Team", i18n: { ar: "teamAr" } },
      ];
      private readonly held = injectFrontendData({
        data: [
          { id: "1", title: "Ship", team: "Core", teamAr: "نواة" },
          { id: "2", title: "Test", team: "Core", teamAr: "ويب" },
        ],
        urlSync: false,
      });
      // No engine: the table groups the rows itself.
      readonly source = computed(() => ({
        ...this.held(),
        tableEngine: undefined,
      }));
      readonly rowKey = (row: { id: string }) => row.id;
      readonly features = [grouping("team")];
    }
    const fixture = TestBed.createComponent(Localized);
    document.body.append(fixture.nativeElement as HTMLElement);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const names = all("group-row").map((group) => group.textContent);
    expect(names).toHaveLength(2);
    expect(names[0]).toContain("نواة");
    expect(names[1]).toContain("ويب");
  });

  it("selects a group's rows from its header checkbox", async () => {
    const settle = await mount([grouping("team")], { selectable: true });
    const [core] = all("group-select") as HTMLInputElement[];
    expect(
      all("group-select").map((box) => box.getAttribute("aria-label"))
    ).toEqual(["Select all: Core", "Select all: Web"]);
    core!.click();
    await settle();
    const rowBoxes = all("checkbox").filter(
      (box) => box.closest("[data-adapttable-part='selection-cell']") !== null
    ) as HTMLInputElement[];
    expect(rowBoxes.map((box) => box.checked)).toEqual([
      true,
      true,
      true,
      false,
      false,
    ]);
    expect((all("group-select")[0] as HTMLInputElement).checked).toBe(true);
    expect((all("group-select")[1] as HTMLInputElement).checked).toBe(false);
  });
});
