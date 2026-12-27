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
  editingBundleFor,
  extendFeature,
  FEATURE_IMPLEMENTATIONS,
  type FilterDef,
  FIND_IN_TABLE_IMPLEMENTATION,
  injectLazyChildren,
  injectTreeExpansion,
  provideAdaptTableFeatures,
  type TreeImplementation,
  withFeatureImplementation,
} from "@adapttable/angular";
import {
  FILTER_HEADER,
  type FilterHeaderControlProps,
  slotRender,
  TOOLBAR_EXTRAS,
} from "@adapttable/angular/adapter";
import { feature } from "@adapttable/angular/features";
import { columnMenu } from "@adapttable/angular-unstyled/column-menu";
import { editing } from "@adapttable/angular-unstyled/editing";
import { filters } from "@adapttable/angular-unstyled/filters";
import { urlState } from "@adapttable/angular-unstyled/url-state";
import { Component, input } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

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
  template: `<span data-host-funnel>{{ props().def.key }}</span>`,
})
class HostFunnel {
  readonly props = input.required<FilterHeaderControlProps<unknown>>();
}

const DEFS: FilterDef<Person>[] = [{ key: "name", type: "text" }];

@Component({
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="data"
      [columns]="columns"
      [rowKey]="rowKey"
      [forceMobile]="false"
      [features]="features()"
      [defaultColumnLayout]="layout()"
      (columnLayoutChange)="layouts.push($event)"
    />
  `,
})
class Host {
  readonly features = input<readonly AdaptTableFeature[]>([]);
  readonly layout = input<Partial<ColumnLayoutState>>();
  readonly data = PEOPLE;
  readonly columns: ColumnDef<Person>[] = [
    { key: "name", header: "Name", accessor: (row) => row.name },
    { key: "id", header: "Id", accessor: (row) => row.id },
  ];
  readonly rowKey = (row: Person) => row.id;
  readonly layouts: ColumnLayoutState[] = [];
}

async function mount(
  features: readonly AdaptTableFeature[],
  search = "",
  layout?: Partial<ColumnLayoutState>
) {
  TestBed.configureTestingModule({
    providers: [
      {
        provide: ADAPTTABLE_URL_ADAPTER,
        useValue: createMemoryAdapter(search),
      },
      provideAdaptTableFeatures(urlState()),
    ],
  });
  const fixture = TestBed.createComponent(Host);
  fixture.componentRef.setInput("features", features);
  fixture.componentRef.setInput("layout", layout);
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

/** The two ways a host sets options without a factory. */
const WAYS: [string, (options: object, id?: string) => AdaptTableFeature][] = [
  ["feature()", (options, id = "mine") => feature(id, { ...options })],
  [
    "a feature object",
    (options, id = "mine") => ({ id, apply: () => ({ ...options }) }),
  ],
];

describe.each(WAYS)("table options set with %s", (_name, set) => {
  it("resizes a column beside a layout feature", async () => {
    const { part, host, settle } = await mount([
      columnMenu(),
      set({ resizableColumns: true }),
    ]);
    part("resize-handle")!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })
    );
    await settle();
    expect(host.layouts.at(-1)?.widths.name).toBeGreaterThan(0);
  });

  it("draws the Filters button beside a filters feature", async () => {
    const { part } = await mount([
      filters([]),
      set({ filters: DEFS, filtersMode: "drawer" }),
    ]);
    expect(part("filters-button")).not.toBeNull();
  });

  it("draws a host's header filters beside a filters feature", async () => {
    const { element } = await mount([
      filters(DEFS),
      extendFeature(set({ headerFilters: true }), [
        slotRender(FILTER_HEADER, () => HostFunnel),
      ]),
    ]);
    expect(element.querySelector("[data-host-funnel]")?.textContent).toBe(
      "name"
    );
  });
});

describe("options that need code only feature() brings", () => {
  it("gives a host's button the fullscreen toggle", async () => {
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

  it("reads the density from the address", async () => {
    const { part } = await mount(
      [feature("mine", { densityChooser: true })],
      "density=compact"
    );
    expect(part("root")?.dataset.density).toBe("compact");
  });

  it("opens a row's detail", async () => {
    const { element } = await mount([
      feature("row-detail", {
        renderRowDetail: Panel,
        defaultExpandedRowIds: ["1"],
      }),
    ]);
    const panels = [...element.querySelectorAll("[data-panel]")];
    expect(panels.map((panel) => panel.textContent)).toEqual(["About Ada"]);
  });

  it("resizes a column without another layout feature", async () => {
    const { part, host, settle } = await mount([
      feature("mine", { resizableColumns: true }),
    ]);
    part("resize-handle")!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })
    );
    await settle();
    expect(host.layouts.at(-1)?.widths.name).toBeGreaterThan(0);
  });

  it.each([
    { enableColumnMenu: true },
    { fitColumns: true },
    { collapsibleColumnGroups: true },
    { savedViews: {} },
  ])(
    "applies the table's column layout with feature(id, %o)",
    async (patch) => {
      const { element } = await mount([feature("mine", patch)], "", {
        hidden: ["id"],
      });
      const headers = element.querySelectorAll(
        '[data-adapttable-part="header-cell"]'
      );
      expect(headers).toHaveLength(1);
    }
  );

  it("draws no Filters button without filters(), and names it", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { part } = await mount([
      feature("mine", { filters: DEFS, filtersMode: "drawer" }),
    ]);
    expect(part("filters-button")).toBeNull();
    const said = warn.mock.calls.map((call) => String(call[0]));
    expect(said.some((text) => text.includes("`filters()`"))).toBe(true);
    warn.mockRestore();
  });

  it("names the feature to compose when an object leaves the code out", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    await mount([
      {
        id: "mine",
        apply: () => ({ filters: DEFS, densityChooser: true }),
      },
      {
        id: "tree",
        implementations: { [FEATURE_IMPLEMENTATIONS.tree.id]: {} },
      },
      {
        id: "find-in-table",
        implementations: { [FEATURE_IMPLEMENTATIONS.findInTable.id]: {} },
      },
      {
        id: "editing",
        implementations: {
          [FEATURE_IMPLEMENTATIONS.editing.id]: () => undefined,
        },
      },
      {
        id: "csv",
        implementations: {
          [FEATURE_IMPLEMENTATIONS.exportCsv.id]: () => undefined,
        },
      },
    ]);
    const said = warn.mock.calls.map((call) => String(call[0]));
    for (const factory of ["filters()", "densityChooser()"])
      expect(said.some((text) => text.includes(factory))).toBe(true);
    for (const code of ["tree", "findInTable", "editing", "exportCsv"]) {
      expect(
        said.some(
          (text) =>
            text.includes(`FEATURE_IMPLEMENTATIONS.${code} by hand`) &&
            text.includes("withFeatureImplementation()")
        )
      ).toBe(true);
    }
  });
});

/** A tree of one level, last row first. */
const LAST_FIRST: TreeImplementation = {
  expansion: injectTreeExpansion,
  lazyChildren: injectLazyChildren,
  entries: ({ rows, getRowId }) =>
    rows
      .map((row) => ({
        row,
        key: getRowId(row),
        level: 0,
        hasChildren: false,
        expanded: false,
        path: [],
        descendantIds: [],
      }))
      .reverse(),
  exportExpandedIds: () => new Set(),
  toggle: (_entries, id, actions) => {
    actions.toggle(id);
  },
  closeFailed: () => undefined,
};

it("draws the rows a host's own tree implementation orders", async () => {
  const { element } = await mount([
    withFeatureImplementation(
      { id: "tree", apply: () => ({ getChildren: () => undefined }) },
      FEATURE_IMPLEMENTATIONS.tree,
      LAST_FIRST
    ),
  ]);
  const rows = element.querySelectorAll<HTMLElement>(
    '[data-adapttable-part="row"]'
  );
  expect([...rows].map((row) => row.dataset.rowId)).toEqual(["2", "1"]);
});

it("marks what a host's own find implementation matches", async () => {
  const { state, shortcut, scroll, focus, windowScroll, markAttrs } =
    FIND_IN_TABLE_IMPLEMENTATION;
  const own = { state, shortcut, scroll, focus, windowScroll, markAttrs };
  const { element } = await mount(
    [
      withFeatureImplementation(
        { id: "find-in-table", apply: () => ({ findInTable: true }) },
        FEATURE_IMPLEMENTATIONS.findInTable,
        own
      ),
    ],
    "?find=Ada"
  );
  const marked = [
    ...element.querySelectorAll<HTMLElement>("td[data-cell-match]"),
  ];
  expect(marked.map((cell) => cell.textContent.trim())).toEqual(["Ada"]);
});

it("draws editable cells for a host's own editing implementation", async () => {
  const own = { ...editing<Person>(() => undefined), implementations: {} };
  const { element } = await mount([
    withFeatureImplementation(
      own,
      FEATURE_IMPLEMENTATIONS.editing,
      editingBundleFor
    ),
  ]);
  expect(element.querySelectorAll("adapt-editable-cell")).toHaveLength(4);
});
