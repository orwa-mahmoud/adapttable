import type { ColumnDef, ColumnLayoutState } from "@adapttable/angular";
import { columnLayout } from "@adapttable/angular-unstyled/column-layout";
import { columnMenu } from "@adapttable/angular-unstyled/column-menu";
import { filters } from "@adapttable/angular-unstyled/filters";
import { groupingPanel } from "@adapttable/angular-unstyled/grouping-panel";
import { rowReorder } from "@adapttable/angular-unstyled/row-reorder";
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { columnMenuTests } from "../../angular/test/kit/suites/columnMenu";
import { kit } from "../testing/kit";
import { AdaptDataTable } from "./dataTable";

for (const test of columnMenuTests(kit)) it(test.name, test.run);

interface City {
  id: string;
  name: string;
  country: string;
  population: number;
}

const CITIES: City[] = [
  { id: "1", name: "Dubai", country: "UAE", population: 3 },
  { id: "2", name: "Amman", country: "Jordan", population: 4 },
];

const COLUMNS: ColumnDef<City>[] = [
  {
    key: "name",
    sortable: true,
    renameable: true,
    accessor: (row) => row.name,
  },
  { key: "country", renameable: true, accessor: (row) => row.country },
  {
    key: "population",
    lockVisibility: true,
    accessor: (row) => row.population,
  },
];

@Component({
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="data"
      [columns]="columns"
      [rowKey]="rowKey"
      [urlSync]="false"
      [features]="features"
      [forceMobile]="false"
      (columnLayoutChange)="layouts.push($event)"
    />
  `,
})
class Host {
  readonly data = CITIES;
  readonly columns = COLUMNS;
  readonly rowKey = (row: City) => row.id;
  readonly features = [
    columnMenu({ onRename: (key, name) => this.rename(key, name) }),
  ];
  readonly renames: [string, string][] = [];
  readonly layouts: ColumnLayoutState[] = [];
  readonly rename = (key: string, name: string) => {
    this.renames.push([key, name]);
  };
}

@Component({
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="data"
      [columns]="columns"
      [rowKey]="rowKey"
      [urlSync]="false"
      [forceMobile]="false"
    />
  `,
})
class Plain {
  readonly data = CITIES;
  readonly columns = COLUMNS;
  readonly rowKey = (row: City) => row.id;
}

async function mount() {
  const fixture = TestBed.createComponent(Host);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  document.body.append(element);
  const part = <T extends HTMLElement>(
    name: string,
    root: ParentNode = element
  ) => root.querySelector<T>(`[data-adapttable-part="${name}"]`);
  const parts = <T extends HTMLElement>(
    name: string,
    root: ParentNode = element
  ) => [...root.querySelectorAll<T>(`[data-adapttable-part="${name}"]`)];
  const headers = () =>
    parts("header-cell").map((cell) => cell.dataset.columnKey);
  const settle = () => fixture.whenStable();
  const open = async () => {
    part<HTMLButtonElement>("column-menu-button")!.click();
    await settle();
  };
  const item = (index: number) => parts("column-menu-item")[index];
  return { fixture, element, part, parts, headers, settle, open, item };
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("the unstyled Angular Columns menu", () => {
  it("draws nothing without the feature", async () => {
    const fixture = TestBed.createComponent(Plain);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(
      element.querySelector('[data-adapttable-part="column-menu"]')
    ).toBeNull();
  });

  it("opens a panel listing every column, and closes on Escape", async () => {
    const { part, parts, open, settle } = await mount();
    const button = part<HTMLButtonElement>("column-menu-button");
    expect(button?.getAttribute("aria-expanded")).toBe("false");
    await open();
    expect(button?.getAttribute("aria-expanded")).toBe("true");
    expect(part("column-menu-panel")).not.toBeNull();
    expect(
      parts("column-menu-label").map((label) => label.textContent)
    ).toEqual(["Name", "Country", "Population"]);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await settle();
    expect(part("column-menu-panel")).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it("closes on a press outside it", async () => {
    const { part, open, settle } = await mount();
    await open();
    document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    await settle();
    expect(part("column-menu-panel")).toBeNull();
  });

  it("cancels a rename with Escape or its button", async () => {
    const { part, parts, open, item, settle } = await mount();
    await open();
    const beginRename = async () => {
      parts<HTMLButtonElement>("column-menu-action", item(0))
        .find((action) => action.textContent?.trim() === "Rename column")!
        .click();
      await settle();
    };
    part<HTMLButtonElement>("column-menu-more", item(0))!.click();
    await settle();
    await beginRename();
    part("column-rename-input", item(0))!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
    );
    await settle();
    expect(part("column-rename-form", item(0))).toBeNull();
    await beginRename();
    part<HTMLButtonElement>("column-rename-cancel", item(0))!.click();
    await settle();
    expect(part("column-rename-form", item(0))).toBeNull();
  });
});

describe("a controlled column layout", () => {
  @Component({
    imports: [AdaptDataTable],
    template: `
      <adapt-data-table
        [data]="data"
        [columns]="columns"
        [rowKey]="rowKey"
        [urlSync]="false"
        [forceMobile]="false"
        [columnLayout]="layout()"
        [features]="features"
        (columnLayoutChange)="layout.set($event)"
      />
    `,
  })
  class Controlled {
    readonly features = [columnLayout()];
    readonly data = CITIES;
    readonly columns = COLUMNS;
    readonly rowKey = (row: City) => row.id;
    readonly layout = signal<ColumnLayoutState>({
      hidden: ["name"],
      order: [],
      pinned: {},
      widths: {},
    });
  }

  it("shows the layout the host holds", async () => {
    const fixture = TestBed.createComponent(Controlled);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const headers = () =>
      [
        ...element.querySelectorAll<HTMLElement>(
          '[data-adapttable-part="header-cell"]'
        ),
      ].map((cell) => cell.dataset.columnKey);
    expect(headers()).toEqual(["country", "population"]);
    fixture.componentInstance.layout.set({
      hidden: [],
      order: ["population"],
      pinned: {},
      widths: {},
    });
    await fixture.whenStable();
    expect(headers()).toEqual(["population", "name", "country"]);
  });
});

describe("the Columns menu beside other features", () => {
  @Component({
    imports: [AdaptDataTable],
    template: `
      <adapt-data-table
        [data]="data"
        [columns]="columns"
        [rowKey]="rowKey"
        [urlSync]="false"
        [forceMobile]="false"
        [features]="features"
      />
    `,
  })
  class Composed {
    readonly data = CITIES;
    readonly columns: ColumnDef<City>[] = [
      { key: "name", header: "Name", accessor: (row) => row.name },
      {
        key: "country",
        header: "Country",
        accessor: (row) => row.country,
        filter: "text",
      },
    ];
    readonly rowKey = (row: City) => row.id;
    readonly features = [
      columnMenu(),
      filters<City>(),
      groupingPanel(),
      rowReorder<City>({ onRowReorder: () => undefined }),
    ];
  }

  const parts = (name: string, root: ParentNode = document) => [
    ...root.querySelectorAll<HTMLElement>(`[data-adapttable-part="${name}"]`),
  ];

  async function mount() {
    const fixture = TestBed.createComponent(Composed);
    document.body.append(fixture.nativeElement as HTMLElement);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const click = async (target: HTMLElement | undefined) => {
      target!.click();
      await fixture.whenStable();
    };
    const row = (label: string) =>
      parts("column-menu-item").find((item) =>
        item.textContent.includes(label)
      );
    const act = async (label: string) => {
      await click(parts("column-menu-more", row("Country")!)[0]);
      await click(
        parts("column-menu-action").find((item) =>
          item.textContent.includes(label)
        )
      );
    };
    await click(parts("column-menu-button")[0]);
    return { click, row, act };
  }

  afterEach(() => {
    document.body.replaceChildren();
  });

  it("opens the filters from a column", async () => {
    const { act } = await mount();
    expect(parts("filters-popover")).toHaveLength(0);
    await act("Filter column");
    expect(parts("filters-popover")).toHaveLength(1);
  });

  it("groups by a column", async () => {
    const { act } = await mount();
    await act("Group by Country");
    expect(parts("group-row")).toHaveLength(2);
  });

  it("hides and shows the reorder column", async () => {
    const { click, row } = await mount();
    const toggle = () => parts("column-menu-visibility", row("Reorder row"))[0];
    expect(parts("reorder-cell")).toHaveLength(2);
    await click(toggle());
    expect(parts("reorder-cell")).toHaveLength(0);
    expect(parts("reorder-header")).toHaveLength(0);
    await click(toggle());
    expect(parts("reorder-cell")).toHaveLength(2);
  });
});
