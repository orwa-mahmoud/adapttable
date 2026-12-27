/** Shared shell behavior exercised through the native reference kit's slots. */

import { cellNavigation } from "@adapttable/angular-unstyled/cell-navigation";
import { editing } from "@adapttable/angular-unstyled/editing";
import { exportCsv } from "@adapttable/angular-unstyled/export";
import { filters } from "@adapttable/angular-unstyled/filters";
import { findInTable } from "@adapttable/angular-unstyled/find-in-table";
import { grouping } from "@adapttable/angular-unstyled/grouping";
import { rowDetail } from "@adapttable/angular-unstyled/row-detail";
import { search as searchBox } from "@adapttable/angular-unstyled/search";
import { selection } from "@adapttable/angular-unstyled/selection";
import { tree } from "@adapttable/angular-unstyled/tree";
import { urlState } from "@adapttable/angular-unstyled/url-state";
import { virtualize } from "@adapttable/angular-unstyled/virtualize";
import { Component, computed, input, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, it, onTestFinished, vi } from "vitest";

import { AdaptDataTable } from "../../../adapter-angular-unstyled/src/dataTable";
import type { AdaptTableFeature } from "../featureHost";

it("keeps search and selection scoped to each inherited table shell", async () => {
  @Component({
    imports: [AdaptDataTable],
    template: `
      <adapt-data-table
        [data]="rows"
        [columns]="columns"
        [rowKey]="rowKey"
        [forceMobile]="false"
        [features]="firstFeatures"
      />
      <adapt-data-table
        [data]="rows"
        [columns]="columns"
        [rowKey]="rowKey"
        [forceMobile]="false"
        [features]="secondFeatures"
      />
    `,
  })
  class Host {
    readonly rows = [
      { id: "ada", name: "Ada" },
      { id: "grace", name: "Grace" },
    ];
    readonly columns = [
      { key: "name", accessor: (row: { name: string }) => row.name },
    ];
    readonly rowKey = (row: { id: string }) => row.id;
    firstSelection: string[] = [];
    secondSelection: string[] = [];
    readonly firstFeatures = [
      searchBox(),
      selection({
        onSelectionChange: (ids) => {
          this.firstSelection = ids;
        },
      }),
    ];
    readonly secondFeatures = [
      searchBox(),
      selection({
        onSelectionChange: (ids) => {
          this.secondSelection = ids;
        },
      }),
    ];
  }
  const fixture = TestBed.createComponent(Host);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  const tables = element.querySelectorAll("adapt-data-table");
  const search = tables[0]!.querySelector<HTMLInputElement>(
    '[data-adapttable-part="search-field"] input'
  )!;
  search.value = "Ada";
  search.dispatchEvent(new Event("input", { bubbles: true }));
  await fixture.whenStable();
  await expect
    .poll(
      () => tables[0]!.querySelectorAll('[data-adapttable-part="row"]').length
    )
    .toBe(1);
  expect(
    tables[1]!.querySelectorAll('[data-adapttable-part="row"]')
  ).toHaveLength(2);
  tables[0]!
    .querySelector<HTMLInputElement>(
      '[data-adapttable-part="row"] input[type="checkbox"]'
    )!
    .click();
  await fixture.whenStable();
  expect(fixture.componentInstance.firstSelection).toEqual(["ada"]);
  expect(fixture.componentInstance.secondSelection).toEqual([]);
  fixture.destroy();
});

it.each([false, true])(
  "refreshes and removes a host summary without rebuilding its table (mobile=%s)",
  async (mobile) => {
    @Component({
      imports: [AdaptDataTable],
      template: `<adapt-data-table
        [data]="rows"
        [columns]="columns"
        [rowKey]="rowKey"
        [forceMobile]="mobile"
        [summaryRow]="summary()"
      />`,
    })
    class Host {
      readonly rows = [{ id: "one", name: "Ada" }];
      readonly columns = [
        { key: "name", accessor: (row: { name: string }) => row.name },
      ];
      readonly rowKey = (row: { id: string }) => row.id;
      readonly mobile = mobile;
      readonly summary = signal<(() => Record<string, unknown>) | undefined>(
        () => ({ name: "Sum total" })
      );
    }
    const fixture = TestBed.createComponent(Host);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const total = () =>
      root.querySelector(
        '[data-adapttable-part="summary-row"], [data-adapttable-part="summary-card"]'
      );
    try {
      expect(total()?.textContent).toContain("Sum total");
      fixture.componentInstance.summary.set(() => ({ name: "Count total" }));
      await fixture.whenStable();
      expect(total()?.textContent).toContain("Count total");
      expect(root.textContent).not.toContain("Sum total");
      fixture.componentInstance.summary.set(undefined);
      await fixture.whenStable();
      expect(total()).toBeNull();
      fixture.componentInstance.summary.set(() => ({ name: "Restored total" }));
      await fixture.whenStable();
      expect(total()?.textContent).toContain("Restored total");
    } finally {
      fixture.destroy();
    }
  }
);

interface Item {
  readonly id: string;
  readonly name: string;
  readonly team: string;
  readonly items?: readonly Item[];
}
const itemColumns = [
  { key: "name", accessor: (row: Item) => row.name },
  { key: "team", accessor: (row: Item) => row.team },
];

@Component({ template: `<p>Detail</p>` })
class DetailPanel {}

@Component({
  imports: [AdaptDataTable],
  template: `<adapt-data-table
    [data]="rows()"
    [columns]="columns"
    [rowKey]="rowKey"
    [dir]="dir()"
    [forceMobile]="false"
    [paginationMode]="mode()"
    [maxHeight]="mode() === 'infinite' ? 200 : undefined"
    [features]="composed()"
  />`,
})
class ItemsHost {
  readonly rows = input<readonly Item[]>([]);
  readonly features = input<readonly AdaptTableFeature[]>([]);
  readonly mode = input<"paged" | "infinite">("paged");
  readonly dir = input<"ltr" | "rtl">("ltr");
  readonly columns = itemColumns;
  readonly rowKey = (row: Item) => row.id;
  readonly urlSync = input(false);
  readonly composed = computed(() =>
    this.urlSync() ? [...this.features(), urlState()] : this.features()
  );
}

async function mountItems(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(ItemsHost);
  for (const [name, value] of Object.entries(inputs)) {
    fixture.componentRef.setInput(name, value);
  }
  const root = fixture.nativeElement as HTMLElement;
  document.body.append(root);
  onTestFinished(() => {
    fixture.destroy();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return {
    fixture,
    parts: <T extends HTMLElement>(name: string) => [
      ...root.querySelectorAll<T>(`[data-adapttable-part="${name}"]`),
    ],
    settle: () => fixture.whenStable(),
  };
}

it("returns to the table's top when a filter takes another value", async () => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, -400, 800, 900)
  );
  const scrollBy = vi.spyOn(window, "scrollBy").mockReturnValue(undefined);
  onTestFinished(() => {
    history.replaceState(null, "", location.pathname);
  });
  const { parts, settle } = await mountItems({
    urlSync: true,
    rows: [
      { id: "a", name: "Ada", team: "Core" },
      { id: "b", name: "Grace", team: "Web" },
    ],
    features: [filters([{ key: "team", type: "text", label: "Team" }])],
  });
  const names = () => parts("row").map((row) => row.dataset.rowId);
  const choose = async (team: string) => {
    history.replaceState(null, "", `?f_team=${team}`);
    dispatchEvent(new PopStateEvent("popstate"));
    await settle();
  };

  await choose("Core");
  expect(names()).toEqual(["a"]);
  expect(scrollBy).toHaveBeenCalledTimes(1);
  await choose("Web");
  expect(names()).toEqual(["b"]);
  expect(scrollBy).toHaveBeenCalledTimes(2);
  await choose("Web");
  expect(scrollBy).toHaveBeenCalledTimes(2);
});

it("turns a closed detail's chevron when the direction changes", async () => {
  const { fixture, parts, settle } = await mountItems({
    rows: [{ id: "a", name: "Ada", team: "Core" }],
    features: [rowDetail(DetailPanel)],
  });
  const chevron = () => parts("expand-button")[0]!.querySelector("svg")!;
  expect(chevron().style.transform).toBe("");
  fixture.componentRef.setInput("dir", "rtl");
  await settle();
  expect(chevron().style.transform).toBe("rotate(180deg)");
  fixture.componentRef.setInput("dir", "ltr");
  await settle();
  expect(chevron().style.transform).toBe("");
});

const MANY = Array.from({ length: 60 }, (_, index): Item => ({
  id: String(index),
  name: `Item ${index}`,
  team: "Core",
}));

it.each([
  {
    kind: "grouped",
    rows: MANY,
    shape: () => grouping("team"),
    leaves: 60,
    rowCount: "60",
  },
  {
    kind: "tree",
    rows: [{ id: "root", name: "Item root", team: "Core", items: MANY }],
    shape: () =>
      tree<Item>({
        getChildren: (row) => row.items,
        expandedIds: ["root"],
      }),
    leaves: 61,
    rowCount: "61",
  },
])(
  "numbers, finds and exports every row of a windowed $kind table",
  async ({ rows, shape, leaves, rowCount }) => {
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
      function (this: HTMLElement) {
        return this.dataset.adapttablePart === "scroll-box" ? 200 : 40;
      }
    );
    const files: Blob[] = [];
    vi.stubGlobal("URL", {
      createObjectURL: (file: Blob) => {
        files.push(file);
        return "blob:items";
      },
      revokeObjectURL: () => undefined,
    });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockReturnValue(undefined);
    const { parts, settle } = await mountItems({
      rows,
      mode: "infinite",
      features: [
        shape(),
        cellNavigation(),
        findInTable({ button: true }),
        exportCsv<Item>(),
        virtualize({ estimateRowSize: 40 }),
      ],
    });
    expect(parts("row").length).toBeGreaterThan(0);
    expect(parts("row").length).toBeLessThan(40);
    expect(parts("table")[0]!.getAttribute("aria-rowcount")).toBe(rowCount);

    parts("find-button")[0]!.click();
    await settle();
    const input = parts("find-bar")[0]!.querySelector("input")!;
    input.value = "Item";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
    await expect
      .poll(() => parts("find-bar")[0]!.textContent)
      .toContain(String(leaves));

    parts("export-csv-button")[0]!.click();
    await vi.waitFor(() => expect(files).toHaveLength(1));
    const file = await files[0]!.text();
    expect(file.match(/Item \w+/g)).toHaveLength(leaves);
  }
);

it("stops calling a save handler that was taken away, and calls only the one given back", async () => {
  interface Person {
    readonly id: string;
    readonly name: string;
  }
  const saved: string[] = [];
  const saveTo = (name: string) =>
    editing<Person>((_row, _key, value) => {
      saved.push(`${name}: ${String(value)}`);
    });
  @Component({
    imports: [AdaptDataTable],
    template: `
      <adapt-data-table
        [data]="rows"
        [columns]="columns"
        [rowKey]="rowKey"
        [forceMobile]="false"
        [features]="features()"
      />
    `,
  })
  class Host {
    readonly features = input<readonly AdaptTableFeature[]>([]);
    readonly rows: Person[] = [{ id: "1", name: "Ada" }];
    readonly columns = [
      {
        key: "name",
        editable: true,
        accessor: (row: Person) => row.name,
      },
    ];
    readonly rowKey = (row: Person) => row.id;
  }
  const fixture = TestBed.createComponent(Host);
  const root = fixture.nativeElement as HTMLElement;
  document.body.append(root);
  onTestFinished(() => {
    root.remove();
  });
  const declare = async (features: readonly AdaptTableFeature[]) => {
    fixture.componentRef.setInput("features", features);
    await fixture.whenStable();
  };
  const part = <T extends HTMLElement>(name: string) =>
    root.querySelector<T>(`[data-adapttable-part="${name}"]`);
  const save = async (value: string) => {
    part("edit-cell-activate")!.dispatchEvent(
      new MouseEvent("dblclick", { bubbles: true })
    );
    await fixture.whenStable();
    const editor = part<HTMLInputElement>("edit-cell-editor")!;
    editor.value = value;
    editor.dispatchEvent(new Event("input"));
    editor.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
    );
    await fixture.whenStable();
  };
  fixture.autoDetectChanges();
  await declare([saveTo("first")]);
  await save("Grace");
  await declare([]);
  expect(part("edit-cell-activate")).toBeNull();
  await declare([saveTo("second")]);
  await save("Hedy");
  expect(saved).toEqual(["first: Grace", "second: Hedy"]);
});

it("keeps a running export when the features are declared again", async () => {
  const runs: ((result: { url: string }) => void)[] = [];
  @Component({
    imports: [AdaptDataTable],
    template: `
      <adapt-data-table
        [data]="rows"
        [columns]="columns"
        [rowKey]="rowKey"
        [forceMobile]="false"
        [features]="features()"
      />
    `,
  })
  class Host {
    readonly version = signal(1);
    readonly rows = [{ id: "1" }];
    readonly columns = [{ key: "id" }];
    readonly rowKey = (row: { id: string }) => row.id;
    readonly features = computed(() => {
      const version = this.version();
      return [
        exportCsv({
          scope: "all",
          onExportAll: (_query, { setMessage }) => {
            setMessage?.(`Run of ${String(version)}`);
            return new Promise((resolve) => {
              runs.push(resolve);
            });
          },
        }),
      ];
    });
  }
  const fixture = TestBed.createComponent(Host);
  const root = fixture.nativeElement as HTMLElement;
  document.body.append(root);
  onTestFinished(() => {
    root.remove();
  });
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const part = <T extends HTMLElement>(name: string) =>
    root.querySelector<T>(`[data-adapttable-part="${name}"]`);
  const message = () => part("export-progress-message")?.textContent;
  part("export-csv-button")!.click();
  await vi.waitFor(async () => {
    await fixture.whenStable();
    expect(message()).toBe("Run of 1");
  });
  fixture.componentInstance.version.set(2);
  await fixture.whenStable();
  expect(message()).toBe("Run of 1");
  runs[0]!({ url: "https://example.test/one.csv" });
  await vi.waitFor(async () => {
    await fixture.whenStable();
    expect(part("export-progress-download")?.getAttribute("href")).toBe(
      "https://example.test/one.csv"
    );
  });
  // The next run is the one declared last.
  part("export-csv-button")!.click();
  await vi.waitFor(async () => {
    await fixture.whenStable();
    expect(message()).toBe("Run of 2");
  });
});

it("hands plugins the registered commands, until the palette is turned off", async () => {
  let runtime: { readonly view: () => unknown } | undefined;
  const palette = () =>
    (
      runtime!.view() as
        | { commandPalette?: { commands: readonly { key: string }[] } }
        | undefined
    )?.commandPalette?.commands.map((command) => command.key);
  const reader: AdaptTableFeature = {
    id: "reader",
    mount: (context) => {
      runtime = context.runtime;
    },
  };
  const plugin: AdaptTableFeature = {
    id: "plugin",
    setup: (host) => {
      host.registerCommand({
        key: "refresh",
        label: "Refresh",
        onSelect: () => undefined,
      });
    },
  };
  const { fixture, settle } = await mountItems({
    rows: [{ id: "a", name: "Ada", team: "Core" }],
    features: [reader],
  });
  expect(palette()).toBeUndefined();

  fixture.componentRef.setInput("features", [reader, plugin]);
  await settle();
  expect(palette()).toEqual(["refresh"]);

  fixture.componentRef.setInput("features", [
    reader,
    plugin,
    { id: "no-palette", apply: () => ({ commandPalette: false }) },
  ]);
  await settle();
  expect(palette()).toBeUndefined();
});
