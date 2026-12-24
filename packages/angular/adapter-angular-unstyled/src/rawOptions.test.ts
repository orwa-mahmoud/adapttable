/**
 * Table options a host sets with `feature()`, or with a feature object of its
 * own, in place of the built-in factory.
 */
import {
  ADAPTTABLE_URL_ADAPTER,
  type AdaptTableFeature,
  type ColumnDef,
  type ColumnLayoutState,
  createMemoryAdapter,
  extendFeature,
} from "@adapttable/angular";
import { slotRender, TOOLBAR_EXTRAS } from "@adapttable/angular/adapter";
import { feature } from "@adapttable/angular/features";
import { Component, input } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it } from "vitest";

import { AdaptFullscreenButton } from "./components/toolbarExtras";
import { AdaptDataTable } from "./dataTable";

interface Person {
  id: string;
  name: string;
}

const PEOPLE: Person[] = [
  { id: "1", name: "Ada" },
  { id: "2", name: "Grace" },
];

@Component({ template: `<p data-panel>About {{ row().name }}</p>` })
class Panel {
  readonly row = input.required<Person>();
}

@Component({
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="data"
      [columns]="columns"
      [rowKey]="rowKey"
      [forceMobile]="false"
      [features]="features()"
      (columnLayoutChange)="layouts.push($event)"
    />
  `,
})
class Host {
  readonly features = input<readonly AdaptTableFeature[]>([]);
  readonly data = PEOPLE;
  readonly columns: ColumnDef<Person>[] = [
    { key: "name", header: "Name", accessor: (row) => row.name },
  ];
  readonly rowKey = (row: Person) => row.id;
  readonly layouts: ColumnLayoutState[] = [];
}

async function mount(features: readonly AdaptTableFeature[], search = "") {
  TestBed.configureTestingModule({
    providers: [
      {
        provide: ADAPTTABLE_URL_ADAPTER,
        useValue: createMemoryAdapter(search),
      },
    ],
  });
  const fixture = TestBed.createComponent(Host);
  fixture.componentRef.setInput("features", features);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  document.body.append(element);
  return {
    element,
    host: fixture.componentInstance,
    part: (name: string) =>
      element.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`),
    settle: () => fixture.whenStable(),
  };
}

afterEach(() => {
  document.body.replaceChildren();
  Reflect.deleteProperty(document, "fullscreenEnabled");
});

describe("table options set without their factory", () => {
  it("resizes a column with resizableColumns", async () => {
    const { part, host, settle } = await mount([
      feature("mine", { resizableColumns: true }),
    ]);
    part("resize-handle")!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })
    );
    await settle();
    expect(host.layouts.at(-1)?.widths.name).toBeGreaterThan(0);
  });

  it("reads the density from the address with densityChooser", async () => {
    const { part } = await mount(
      [feature("mine", { densityChooser: true })],
      "density=compact"
    );
    expect(part("root")?.dataset.density).toBe("compact");
  });

  it("gives a host's button the toggle with fullscreen", async () => {
    Object.defineProperty(document, "fullscreenEnabled", {
      configurable: true,
      value: true,
    });
    const { part } = await mount([
      extendFeature(feature("mine", { fullscreen: true }), [
        slotRender(TOOLBAR_EXTRAS, () => AdaptFullscreenButton),
      ]),
    ]);
    expect(part("fullscreen-toggle")).not.toBeNull();
  });

  it("draws the Filters button with filters", async () => {
    const { part } = await mount([
      feature("mine", {
        filters: [{ key: "name", type: "text" }],
        filtersMode: "drawer",
      }),
    ]);
    expect(part("filters-button")).not.toBeNull();
  });

  it.each([
    [
      "feature()",
      feature("row-detail", {
        renderRowDetail: Panel,
        defaultExpandedRowIds: ["1"],
      }),
    ],
    [
      "a feature object",
      {
        id: "row-detail",
        apply: () => ({
          renderRowDetail: Panel,
          defaultExpandedRowIds: ["1"],
        }),
      },
    ],
  ] satisfies [string, AdaptTableFeature][])(
    "opens a row's detail declared with %s",
    async (_name, detail) => {
      const { element } = await mount([detail]);
      const panels = [...element.querySelectorAll("[data-panel]")];
      expect(panels.map((panel) => panel.textContent)).toEqual(["About Ada"]);
    }
  );
});
