import {
  type ColumnDef,
  extendFeature,
  type FilterDef,
  type FilterFormSource,
  filterRuntimeFor,
  type FilterTypeSpec,
  injectDataTable,
  injectFrontendData,
  type TableLabels,
} from "@adapttable/angular";
import {
  defaultFilterRegistry,
  defaultLabels,
  FILTER_HEADER,
  type FilterHeaderControlProps,
  type FilterOverlaySlotProps,
  type FilterWidgetRenderProps,
  rangeFilterSpecs,
  slotRender,
  textFilterSpecs,
} from "@adapttable/angular/adapter";
import { headerFilters as bindingHeaderFilters } from "@adapttable/angular/features";
import {
  filters,
  filtersDeclared,
  filtersWith,
  filterTypes,
  textFilterWidget,
} from "@adapttable/angular-unstyled/filters";
import { headerFilters } from "@adapttable/angular-unstyled/header-filters";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  signal,
  type TemplateRef,
  viewChild,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";

import { declareFeatureOptions } from "../../angular/test/kit/declareFeatureOptions";
import { filtersTests } from "../../angular/test/kit/suites/filters";
import { kit } from "../testing/kit";
import { AdaptAutoFilterForm } from "./components/autoFilterForm";
import { AdaptFilterDrawer } from "./components/filterPanel";
import { AdaptFilterPopover } from "./components/filterPopover";
import { AdaptDataTable } from "./dataTable";
import type { FiltersMode } from "./tableFilters";

for (const test of filtersTests(kit)) it(test.name, test.run);

interface Person {
  id: string;
  name: string;
  city: string;
  age: number;
  active: boolean;
  joined: string;
  team: string;
}

const PEOPLE: Person[] = [
  {
    id: "1",
    name: "Ada",
    city: "Dubai",
    age: 36,
    active: true,
    joined: "2020-01-10",
    team: "a",
  },
  {
    id: "2",
    name: "Grace",
    city: "Amman",
    age: 28,
    active: false,
    joined: "2021-06-01",
    team: "b",
  },
  {
    id: "3",
    name: "Linus",
    city: "Dubai",
    age: 54,
    active: true,
    joined: "2019-03-15",
    team: "b",
  },
];

const COLUMNS: ColumnDef<Person>[] = [
  { key: "name", accessor: (row) => row.name },
  { key: "city", accessor: (row) => row.city },
  { key: "age", accessor: (row) => row.age },
];

const DEFS: FilterDef<Person>[] = [
  { key: "name", type: "text" },
  {
    key: "city",
    type: "select",
    options: [
      { value: "Dubai", label: "Dubai" },
      { value: "Amman", label: "Amman" },
    ],
  },
  { key: "age", type: "numberRange" },
  { key: "active", type: "boolean" },
  { key: "joined", type: "dateRange" },
  {
    key: "team",
    type: "multiSelect",
    options: [
      { value: "a", label: "A" },
      { value: "b", label: "B" },
    ],
  },
];

@Component({
  imports: [AdaptDataTable],
  template: `
    <ng-template #custom let-props let-source="source" let-labels="labels">
      <input
        data-custom-filter
        [attr.aria-label]="props.def.label"
        [placeholder]="labels.search"
        [value]="source.extra[props.def.key] ?? ''"
        (input)="source.setExtra(props.def.key, $any($event.target).value)"
      />
    </ng-template>
    <adapt-data-table
      [data]="data"
      [columns]="columns"
      [rowKey]="rowKey"
      [urlSync]="false"
      [forceMobile]="false"
      [features]="shown()"
      [labels]="labels()"
    />
  `,
})
class Host {
  readonly features = input([filters(DEFS)]);
  readonly mode = input<FiltersMode>("popover");
  readonly shown = computed(() =>
    declareFeatureOptions(this.features(), {
      filters: { filtersMode: this.mode() },
    })
  );
  readonly labels = input<Partial<TableLabels> | undefined>(undefined);
  readonly custom =
    viewChild.required<TemplateRef<FilterWidgetRenderProps<Person>>>("custom");
  readonly data = PEOPLE;
  readonly columns = COLUMNS;
  readonly rowKey = (row: Person) => row.id;
}

@Component({
  template: `<span data-host-funnel>{{ props().def.key }}</span>`,
})
class HostFunnel {
  readonly props = input.required<FilterHeaderControlProps<unknown>>();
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
      [features]="features"
    />
  `,
})
class HeaderFilterHost {
  readonly data = PEOPLE;
  readonly columns: ColumnDef<Person>[] = [
    { key: "name", accessor: (row) => row.name, filter: "text" },
    { key: "age", accessor: (row) => row.age },
  ];
  readonly rowKey = (row: Person) => row.id;
  readonly features = [
    extendFeature(bindingHeaderFilters(), [
      slotRender(FILTER_HEADER, () => HostFunnel),
    ]),
  ];
}

async function mount(
  features = [filters(DEFS)],
  mode: FiltersMode = "popover"
) {
  const fixture = TestBed.createComponent(Host);
  fixture.componentRef.setInput("features", features);
  fixture.componentRef.setInput("mode", mode);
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
  const ids = () => parts("row").map((row) => row.dataset.rowId);
  const settle = () => fixture.whenStable();
  const field = (caption: string) =>
    parts("filter-field").find(
      (candidate) =>
        part("filter-label", candidate)?.textContent?.trim() === caption
    );
  const type = async (control: Element | null | undefined, value: string) => {
    const target = control as HTMLInputElement | HTMLSelectElement | null;
    if (!target) throw new Error("target is not rendered");
    target.value = value;
    target.dispatchEvent(
      new Event(target instanceof HTMLSelectElement ? "change" : "input")
    );
    await settle();
  };
  const openFilters = async () => {
    part<HTMLButtonElement>("filters-button")!.click();
    await settle();
  };
  return {
    fixture,
    element,
    part,
    parts,
    ids,
    settle,
    field,
    type,
    openFilters,
  };
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("the unstyled Angular filters", () => {
  it("opens the Filters popover and follows its anchor where ResizeObserver is missing", async () => {
    const setup = globalThis.ResizeObserver;
    vi.stubGlobal("ResizeObserver", undefined);
    try {
      const { part, openFilters } = await mount();
      await openFilters();
      const card = part("filters-popover")!;
      const before = card.style.top;
      expect(before).not.toBe("");
      part("filters-anchor")!.getBoundingClientRect = () =>
        ({
          left: 300,
          right: 400,
          top: 100,
          bottom: 120,
          width: 100,
        }) as DOMRect;
      window.dispatchEvent(new Event("resize"));
      expect(card.style.top).not.toBe(before);
    } finally {
      // The setup file's stand-in goes back for the tests that follow.
      vi.stubGlobal("ResizeObserver", setup);
    }
  });

  it("opens an anchored popover from the Filters button, and closes it", async () => {
    const { part, openFilters, settle } = await mount();
    const button = part<HTMLButtonElement>("filters-button");
    expect(button?.getAttribute("aria-expanded")).toBe("false");
    await openFilters();
    expect(button?.getAttribute("aria-expanded")).toBe("true");
    expect(part("filters-popover")).not.toBeNull();
    expect(part("filters-backdrop")).toBeNull();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await settle();
    expect(part("filters-popover")).toBeNull();
    expect(document.activeElement).toBe(button);
    await openFilters();
    document.body.click();
    await settle();
    expect(part("filters-popover")).toBeNull();
  });

  it("stays closed on the click whose own press closed it", async () => {
    const { part, openFilters, settle } = await mount();
    const button = part<HTMLButtonElement>("filters-button")!;
    await openFilters();
    // A library that closes on the press leaves the click to come after it.
    button.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await settle();
    button.click();
    await settle();
    expect(part("filters-popover")).toBeNull();
    button.click();
    await settle();
    expect(part("filters-popover")).not.toBeNull();
  });

  it("filters by text, and counts and chips what is set", async () => {
    const { part, parts, ids, field, type, openFilters } = await mount();
    await openFilters();
    await type(part("filter-input", field("Name")), "li");
    expect(ids()).toEqual(["3"]);
    expect(part("filters-count")?.textContent).toBe("1");
    expect(parts("chip")[0]?.textContent).toContain("Name");
    expect(part("filters-title")?.textContent).toContain("(1)");
  });

  it("filters by a text widget that omits specs", async () => {
    const { part, parts, ids, field, type, openFilters } = await mount([
      filtersWith([textFilterWidget])<Person>([{ key: "name", type: "text" }]),
    ]);
    await openFilters();
    await type(part("filter-input", field("Name")), "li");
    expect(ids()).toEqual(["3"]);
    expect(parts("chip")[0]?.textContent).toContain("Name");
  });

  it("filters by a text widget that declares specs", async () => {
    const { part, parts, ids, field, type, openFilters } = await mount([
      filtersWith([{ ...textFilterWidget, specs: [] }])<Person>([
        { key: "name", type: "text" },
      ]),
    ]);
    await openFilters();
    await type(part("filter-input", field("Name")), "li");
    expect(ids()).toEqual(["3"]);
    expect(parts("chip")[0]?.textContent).toContain("Name");
  });

  it("filters by a select, a yes/no and a group of checkboxes", async () => {
    const { part, parts, ids, field, type, openFilters, settle } =
      await mount();
    await openFilters();
    await type(part("filter-select", field("City")), "Dubai");
    expect(ids()).toEqual(["1", "3"]);
    await type(part("filter-select", field("Active")), "true");
    expect(ids()).toEqual(["1", "3"]);
    const boxes = parts<HTMLInputElement>("filter-checkbox", field("Team")).map(
      (label) => label.querySelector("input")
    );
    boxes[1]!.click();
    await settle();
    expect(ids()).toEqual(["3"]);
    boxes[1]!.click();
    await settle();
    expect(ids()).toEqual(["1", "3"]);
  });

  it("filters by a number range and a relative date", async () => {
    const { part, parts, ids, field, type, openFilters } = await mount();
    await openFilters();
    const age = field("Age");
    await type(part("filter-operator", age), "gt");
    await type(parts("filter-input", age)[0], "30");
    expect(ids()).toEqual(["1", "3"]);
    await type(part("filter-operator", age), "between");
    const [from, to] = parts<HTMLInputElement>("filter-input", age);
    await type(from, "30");
    await type(to, "40");
    expect(ids()).toEqual(["1"]);
    await type(part("filter-operator", age), "");
    expect(ids()).toEqual(["1", "2", "3"]);
    const joined = field("Joined");
    await type(part("filter-operator", joined), "relative");
    const preset = parts<HTMLSelectElement>("filter-input", joined)[0];
    await type(preset, "last");
    const count = parts<HTMLInputElement>("filter-input", joined)[1];
    expect(count?.type).toBe("number");
    await type(count, "3");
    expect(part("filters-count")).not.toBeNull();
  });

  it("removes a chip, and clears every filter", async () => {
    const { part, parts, ids, field, type, openFilters, settle } =
      await mount();
    await openFilters();
    await type(part("filter-select", field("City")), "Amman");
    expect(ids()).toEqual(["2"]);
    parts<HTMLButtonElement>("chip-remove")[0]!.click();
    await settle();
    expect(ids()).toEqual(["1", "2", "3"]);
    // The chip sits outside the popover, so removing one closed it.
    expect(part("filters-popover")).toBeNull();
    await openFilters();
    await type(part("filter-select", field("City")), "Amman");
    expect(ids()).toEqual(["2"]);
    part<HTMLButtonElement>("filters-clear")!.click();
    await settle();
    expect(ids()).toEqual(["1", "2", "3"]);
    expect(part("chips")).toBeNull();
  });

  it("builds a nested AND/OR filter", async () => {
    const { part, parts, ids, settle, type, openFilters } = await mount();
    await openFilters();
    const summary = part("filter-tree-summary");
    expect(summary?.textContent).toContain("Advanced");
    const tree = part<HTMLDetailsElement>("filter-tree");
    if (!tree) throw new Error("tree is not rendered");
    tree.open = true;
    tree.dispatchEvent(new Event("toggle"));
    await settle();
    const addCondition = () =>
      [...(part("filter-tree-actions")?.querySelectorAll("button") ?? [])][0];
    addCondition()!.click();
    await settle();
    const condition = part("filter-tree-condition");
    expect(condition).not.toBeNull();
    await type(part("filter-input", condition ?? undefined), "Ada");
    expect(ids()).toEqual(["1"]);
    const chips = parts("chip");
    expect(chips.length).toBeGreaterThan(1);
    [
      ...(part("filter-tree-actions")?.querySelectorAll("button") ?? []),
    ][1]!.click();
    await settle();
    expect(parts("filter-tree-group")).toHaveLength(2);
    await type(
      part("filter-operator", part("filter-tree-group") ?? undefined),
      "or"
    );
    parts<HTMLButtonElement>("filter-tree-remove")[0]!.click();
    await settle();
    expect(ids()).toEqual(["1", "2", "3"]);
  });

  it("opens a drawer with a backdrop in drawer mode, and traps focus in it", async () => {
    const { part, openFilters, settle } = await mount(
      [filters(DEFS)],
      "drawer"
    );
    const button = part<HTMLButtonElement>("filters-button");
    expect(button?.hasAttribute("aria-expanded")).toBe(false);
    await openFilters();
    const panel = part("filters-panel");
    expect(panel).not.toBeNull();
    expect(part("filters-backdrop")).not.toBeNull();
    expect(document.activeElement).toBe(panel);
    const last = part<HTMLButtonElement>("filters-done");
    last!.focus();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Tab", shiftKey: true })
    );
    part<HTMLButtonElement>("filters-done")!.click();
    await settle();
    expect(part("filters-panel")).toBeNull();
    await openFilters();
    part<HTMLButtonElement>("filters-backdrop")!.click();
    await settle();
    expect(part("filters-panel")).toBeNull();
    await openFilters();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await settle();
    await new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve(null)));
    });
    expect(part("filters-panel")).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it("puts a funnel on each filterable header", async () => {
    const { part, parts, ids, field, type, settle, element } = await mount([
      filters(DEFS),
      headerFilters(),
    ]);
    const triggers = parts<HTMLDetailsElement>("filter-header-trigger");
    expect(triggers).toHaveLength(3);
    const trigger = triggers[1];
    if (!trigger) throw new Error("trigger is not rendered");
    trigger.open = true;
    trigger.dispatchEvent(new Event("toggle"));
    await settle();
    expect(part("filter-header-cell", trigger)).not.toBeNull();
    await type(part("filter-select", field("City")), "Amman");
    expect(ids()).toEqual(["2"]);
    expect(trigger.querySelector("summary")?.hasAttribute("data-active")).toBe(
      true
    );
    element.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    document.body.dispatchEvent(
      new MouseEvent("pointerdown", { bubbles: true })
    );
    await settle();
  });

  it("draws the host's own funnel for the binding's header filters", async () => {
    const fixture = TestBed.createComponent(HeaderFilterHost);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const funnels = [...element.querySelectorAll("[data-host-funnel]")];
    expect(funnels.map((funnel) => funnel.textContent.trim())).toEqual([
      "name",
    ]);
  });

  it("keeps focus inside the drawer in both directions", async () => {
    const { part, parts, openFilters } = await mount([filters(DEFS)], "drawer");
    await openFilters();
    const panel = part("filters-panel");
    if (!panel) throw new Error("panel is not rendered");
    const focusables = [
      ...panel.querySelectorAll<HTMLElement>("button, input, select"),
    ];
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    first!.focus();
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Tab", shiftKey: true })
    );
    expect(document.activeElement).toBe(last);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
    expect(document.activeElement).toBe(first);
    part<HTMLButtonElement>("filters-button")!.focus();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
    expect(document.activeElement).toBe(first);
    expect(parts("filters-panel")).toHaveLength(1);
  });

  it("keeps the popover open for a press inside it or on a removed node", async () => {
    const { part, openFilters, settle } = await mount();
    await openFilters();
    part("filters-popover")!.click();
    document.createElement("div").click();
    const detached = document.createElement("span");
    document.body.append(detached);
    detached.addEventListener("click", () => {
      detached.remove();
    });
    detached.click();
    await settle();
    expect(part("filters-popover")).not.toBeNull();
  });

  it("closes once when its open button is pressed, and keeps a focused field", async () => {
    const { part, openFilters, settle } = await mount();
    await openFilters();
    const input = part("filters-popover")?.querySelector("input");
    input!.focus();
    document.body.click();
    await settle();
    expect(part("filters-popover")).not.toBeNull();
    const button = part<HTMLButtonElement>("filters-button");
    button!.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    button!.click();
    await settle();
    expect(part("filters-popover")).toBeNull();
  });

  it("ignores other keys in the drawer", async () => {
    const { part, openFilters, settle } = await mount(
      [filters(DEFS)],
      "drawer"
    );
    await openFilters();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "a" }));
    await settle();
    expect(part("filters-panel")).not.toBeNull();
  });

  it("filters by a checklist of every value, with counts and search", async () => {
    const { part, parts, ids, settle, openFilters } = await mount([
      filters<Person>([{ key: "city", type: "checklist" }]),
    ]);
    await openFilters();
    const boxes = () =>
      parts<HTMLInputElement>("filter-checkbox").map((label) =>
        label.querySelector("input")
      );
    expect(boxes()).toHaveLength(2);
    expect(part("filter-checklist-count")!.textContent).toBe("(1)");
    boxes()[0]!.click();
    await settle();
    expect(ids()).toHaveLength(1);
    const search = part<HTMLInputElement>("filter-checklist-search");
    if (search) {
      search.value = "zzz";
      search.dispatchEvent(new Event("input"));
      await settle();
    }
    expect(boxes()).toHaveLength(0);
    const [, clear] = [
      ...(part("filter-checklist-actions")?.querySelectorAll("button") ?? []),
    ];
    clear!.click();
    await settle();
    expect(ids()).toHaveLength(3);
  });
});

describe("filters select labels (unstyled Angular)", () => {
  it("offers the no-restriction option in the host's language", async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentRef.setInput("labels", { filterAll: "Tous" });
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    document.body.append(element);
    element
      .querySelector<HTMLButtonElement>(
        '[data-adapttable-part="filters-button"]'
      )!
      .click();
    await fixture.whenStable();
    const city = [
      ...element.querySelectorAll<HTMLSelectElement>(
        '[data-adapttable-part="filter-select"]'
      ),
    ][0]!;
    expect(
      [...city.options].map((option) => option.textContent.trim())
    ).toEqual(["Tous", "Dubai", "Amman"]);
    expect(city.value).toBe("");
  });
});

const customCreated = vi.fn();
const customDestroyed = vi.fn();

@Component({
  selector: "test-custom-filter",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<input
    data-custom-filter
    [attr.aria-label]="def().label"
    [placeholder]="labels().search"
    [value]="source().extra[def().key] ?? ''"
    (input)="source().setExtra(def().key, $any($event.target).value)"
  />`,
})
class CustomFilter {
  readonly def = input.required<FilterDef<Person>>();
  readonly source = input.required<FilterFormSource<Person>>();
  readonly labels = input.required<Required<TableLabels>>();

  constructor() {
    customCreated();
    inject(DestroyRef).onDestroy(customDestroyed);
  }
}

function customSpec(render: FilterTypeSpec["render"]): FilterTypeSpec {
  return { ...defaultFilterRegistry.get("text")!, type: "custom", render };
}

const CUSTOM_DEFS: readonly FilterDef<Person>[] = [
  { key: "name", type: "custom", label: "Person" },
];

@Component({
  imports: [AdaptAutoFilterForm],
  template: `
    <ng-template #custom let-props let-source="source" let-labels="labels">
      <input
        data-custom-filter
        [attr.aria-label]="props.def.label"
        [placeholder]="labels.search"
        [value]="source.extra[props.def.key] ?? ''"
        (input)="source.setExtra(props.def.key, $any($event.target).value)"
      />
    </ng-template>
    @if (customTemplate()) {
      <adapt-auto-filter-form
        [defs]="defs()"
        [source]="source()"
        [labels]="table.labels()"
        [registry]="filterModel.runtime().registry"
      />
    }
    @for (row of source().rows; track row.id) {
      <span data-filtered-row [attr.data-row-id]="row.id">{{ row.name }}</span>
    }
  `,
})
class AutoFilterFormHost {
  readonly defs = signal<readonly FilterDef<Person>[]>(CUSTOM_DEFS);
  readonly columns = computed(() =>
    this.defs().map((def) => ({ key: def.key, filter: def }))
  );
  readonly customTemplate =
    viewChild<TemplateRef<FilterWidgetRenderProps<Person>>>("custom");
  readonly render = vi.fn(() => this.customTemplate() ?? "");
  readonly filterModel = filterRuntimeFor<Person>({
    columns: this.columns,
    defs: undefined,
    data: PEOPLE,
    filterTypes: [customSpec(this.render)],
  });
  readonly source = injectFrontendData({
    data: PEOPLE,
    columns: this.columns,
    urlSync: false,
    forceMobile: false,
    filterFn: this.filterModel.filterFn,
  });
  readonly table = injectDataTable({
    source: this.source,
    columns: COLUMNS,
    rowKey: (row) => row.id,
  });
}

describe("registered Angular form renderers", () => {
  it("renders a real component before the widget, updates it, and destroys it on close", async () => {
    customCreated.mockClear();
    customDestroyed.mockClear();
    const { fixture, part, ids, openFilters, settle, type } = await mount([
      filters(CUSTOM_DEFS),
      filterTypes([customSpec(() => CustomFilter)]),
    ]);
    await openFilters();
    const field = () =>
      document.querySelector<HTMLInputElement>("[data-custom-filter]")!;
    expect(
      [
        ...document.querySelectorAll<HTMLInputElement>("[data-custom-filter]"),
      ].map((input) => input.getAttribute("aria-label"))
    ).toEqual(["Person"]);
    const original = field();
    expect(original.getAttribute("aria-label")).toBe("Person");
    expect(part("filter-input")).toBeNull();
    await type(original, "Grace");
    expect(ids()).toEqual(["2"]);
    fixture.componentRef.setInput("labels", { search: "Find a person" });
    await settle();
    expect(field()).toBe(original);
    expect(field().value).toBe("Grace");
    expect(field().placeholder).toBe("Find a person");
    expect(customCreated).toHaveBeenCalledTimes(1);
    expect(customDestroyed).not.toHaveBeenCalled();

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await settle();
    expect(field()).toBeNull();
    expect(customDestroyed).toHaveBeenCalledTimes(1);
    await openFilters();
    expect(field().value).toBe("Grace");
    expect(customCreated).toHaveBeenCalledTimes(2);
    fixture.destroy();
    expect(customDestroyed).toHaveBeenCalledTimes(2);
  });

  it("binds a template's named and implicit context to the live filter source", async () => {
    const template: { current?: TemplateRef<FilterWidgetRenderProps<Person>> } =
      {};
    const render = vi.fn(() => template.current ?? "");
    const { fixture, ids, openFilters, settle, type } = await mount([
      filters(CUSTOM_DEFS),
      filterTypes([customSpec(render)]),
    ]);
    template.current = fixture.componentInstance.custom();
    await openFilters();
    const field = () =>
      document.querySelector<HTMLInputElement>("[data-custom-filter]")!;
    expect(
      [
        ...document.querySelectorAll<HTMLInputElement>("[data-custom-filter]"),
      ].map((input) => input.getAttribute("aria-label"))
    ).toEqual(["Person"]);
    const original = field();
    expect(original.getAttribute("aria-label")).toBe("Person");
    expect(render).toHaveBeenCalledWith(
      expect.objectContaining({
        def: expect.objectContaining({ key: "name", type: "custom" }),
        source: expect.objectContaining({ setExtra: expect.any(Function) }),
      })
    );
    await type(original, "li");
    expect(ids()).toEqual(["3"]);
    fixture.componentRef.setInput("labels", { search: "Find a person" });
    await settle();
    expect(field()).toBe(original);
    expect(field().value).toBe("li");
    expect(field().placeholder).toBe("Find a person");
  });

  it("replaces live custom form definitions and binds template writes to the current source", async () => {
    const fixture = TestBed.createComponent(AutoFilterFormHost);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const host = fixture.componentInstance;
    const element = fixture.nativeElement as HTMLElement;
    const field = () =>
      element.querySelector<HTMLInputElement>("[data-custom-filter]")!;
    const ids = () =>
      [...element.querySelectorAll<HTMLElement>("[data-filtered-row]")].map(
        (row) => row.dataset.rowId
      );
    const type = async (value: string) => {
      field().value = value;
      field().dispatchEvent(new Event("input"));
      await fixture.whenStable();
    };
    expect(
      [
        ...element.querySelectorAll<HTMLInputElement>("[data-custom-filter]"),
      ].map((input) => input.getAttribute("aria-label"))
    ).toEqual(["Person"]);
    await type("li");
    expect(host.source().extra).toEqual({ name: "li" });
    expect(ids()).toEqual(["3"]);

    host.defs.set([{ key: "city", type: "custom", label: "Home city" }]);
    await fixture.whenStable();
    expect(field().getAttribute("aria-label")).toBe("Home city");
    expect(field().value).toBe("");
    expect(host.render).toHaveBeenLastCalledWith({
      def: host.defs()[0],
      source: host.source(),
      labels: host.table.labels(),
      className: undefined,
    });
    await type("Dubai");
    expect(host.source().extra).toEqual({ name: "li", city: "Dubai" });
    expect(ids()).toEqual(["1", "3"]);

    host.source().setExtra("city", "Amman");
    await fixture.whenStable();
    expect(field().value).toBe("Amman");
    expect(ids()).toEqual(["2"]);
  });
});

describe("filter card viewport space", () => {
  it("uses above-origin room for a low opener and updates to below room on scroll", async () => {
    const { fixture, part, openFilters, settle } = await mount();
    const host = fixture.debugElement.query(By.directive(AdaptFilterPopover));
    const anchor = (host.nativeElement as HTMLElement).querySelector("span")!;
    let top = window.innerHeight - 48;
    const measurement = vi
      .spyOn(anchor, "getBoundingClientRect")
      .mockImplementation(() =>
        DOMRect.fromRect({ x: 300, y: top, width: 100, height: 32 })
      );
    try {
      await openFilters();
      const panel = part("filters-popover")!;
      expect(panel).not.toBeNull();
      Object.defineProperty(panel, "scrollHeight", { value: 600 });
      vi.spyOn(panel, "getBoundingClientRect").mockImplementation(() =>
        DOMRect.fromRect({
          width: 340,
          height: Math.min(600, Number.parseFloat(panel.style.maxHeight)),
        })
      );
      window.dispatchEvent(new Event("resize"));
      expect(panel.style.maxHeight).toBe("560px");
      top = window.innerHeight - 332;
      window.dispatchEvent(new Event("scroll"));
      await settle();
      expect(panel.style.maxHeight).toBe("288px");
    } finally {
      measurement.mockRestore();
    }
  });
});

@Component({
  imports: [AdaptFilterDrawer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div data-adapttable-part="root">
      <adapt-filter-drawer [props]="overlay()" />
    </div>
    <ng-template #filters />
  `,
})
class DrawerFocusHost {
  readonly open = signal(false);
  readonly count = signal(0);
  private readonly filters =
    viewChild.required<TemplateRef<unknown>>("filters");
  readonly overlay = computed(
    (): FilterOverlaySlotProps<TemplateRef<unknown>> => ({
      open: this.open(),
      onClose: () => this.open.set(false),
      onClearFilters: () => undefined,
      activeFilterCount: this.count(),
      filters: this.filters(),
      labels: defaultLabels,
      dir: "ltr",
    })
  );
}

async function mountDrawer() {
  const fixture = TestBed.createComponent(DrawerFocusHost);
  fixture.autoDetectChanges();
  document.body.append(fixture.nativeElement as HTMLElement);
  await fixture.whenStable();
  return fixture;
}

async function frames() {
  await new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve(null)));
  });
}

describe("drawer focus when the filters button is absent", () => {
  it("returns focus to the control that was active outside the panel", async () => {
    const fixture = await mountDrawer();
    const opener = document.createElement("button");
    document.body.append(opener);
    opener.focus();
    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    expect(document.activeElement?.getAttribute("data-adapttable-part")).toBe(
      "filters-panel"
    );
    fixture.componentInstance.open.set(false);
    await fixture.whenStable();
    await frames();
    expect(document.activeElement).toBe(opener);
  });

  it("leaves focus where it is when that control has left the document", async () => {
    const fixture = await mountDrawer();
    const opener = document.createElement("button");
    document.body.append(opener);
    opener.focus();
    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    opener.remove();
    fixture.componentInstance.open.set(false);
    await fixture.whenStable();
    await frames();
    expect(opener.isConnected).toBe(false);
    expect(document.activeElement).not.toBe(opener);
  });

  it("does not restore focus from an element that is not an HTML control", async () => {
    const fixture = await mountDrawer();
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("tabindex", "0");
    document.body.append(svg);
    svg.focus();
    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    fixture.componentInstance.count.set(1);
    await fixture.whenStable();
    fixture.componentInstance.open.set(false);
    await fixture.whenStable();
    await frames();
    expect(document.activeElement).not.toBe(svg);
  });
});

describe("filtersDeclared", () => {
  it("filters the rows and shows a chip for the declared text type", async () => {
    const { part, parts, ids, field, type, openFilters } = await mount([
      filtersDeclared(
        [textFilterWidget],
        textFilterSpecs()
      )<Person>([{ key: "name", type: "text" }]),
    ]);
    await openFilters();
    await type(part("filter-input", field("Name")), "Ada");
    expect(ids()).toEqual(["1"]);
    expect(parts("chip")[0]?.textContent).toContain("Ada");
  });

  it("draws no field, shows no chip and keeps every row for a missing type", async () => {
    const { part, parts, ids, openFilters } = await mount([
      filtersDeclared(
        [textFilterWidget],
        []
      )<Person>([{ key: "name", type: "declared-missing" }]),
    ]);
    await openFilters();
    expect(parts("filter-field")).toHaveLength(0);
    expect(part("chip")).toBeNull();
    expect(ids()).toEqual(["1", "2", "3"]);
  });

  it("throws when a declared spec has no widget and no render", () => {
    expect(() =>
      filtersDeclared([textFilterWidget], rangeFilterSpecs())
    ).toThrow(/"numberRange" draws "numberRange"/);
  });
});
