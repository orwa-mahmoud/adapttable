import {
  type ColumnDef,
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
  type FilterWidgetRenderProps,
} from "@adapttable/angular/adapter";
import { filters, filterTypes } from "@adapttable/taiga-ui/filters";
import { headerFilters } from "@adapttable/taiga-ui/header-filters";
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
import { TuiDropdownOptionsDirective } from "@taiga-ui/core";

import { declareFeatureOptions } from "../../angular/test/kit/declareFeatureOptions";
import { filtersTests } from "../../angular/test/kit/suites/filters";
import { AdaptHeaderFilterTrigger } from "../header-filters/headerFilterTrigger";
import { kit } from "../testing/kit";
import { AdaptAutoFilterForm } from "./components/autoFilterForm";
import { AdaptFilterPopover } from "./components/filterPopover";
import { AdaptDataTable } from "./dataTable";
import { type FiltersMode } from "./tableFilters";
import { AdaptTaigaRoot } from "./taigaRoot";
import {
  chooseTaigaOption,
  clearTaigaSelection,
  clickOutsideTaiga,
  taigaCleaner,
  taigaOptions,
} from "./taigaTestHelpers";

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
  ) =>
    root.querySelector<T>(
      `:is([data-adapttable-part="${name}"], [data-taiga-part="${name}"])`
    );
  const parts = <T extends HTMLElement>(
    name: string,
    root: ParentNode = element
  ) => [
    ...root.querySelectorAll<T>(
      `:is([data-adapttable-part="${name}"], [data-taiga-part="${name}"])`
    ),
  ];
  const ids = () => parts("row").map((row) => row.dataset.rowId);
  const settle = () => fixture.whenStable();
  const field = (caption: string) =>
    parts("filter-field").find(
      (candidate) =>
        part("filter-label", candidate)?.textContent?.trim() === caption
    );
  const type = async (control: Element | null | undefined, value: string) => {
    const target = control as HTMLInputElement | null;
    if (!target) throw new Error("target is not rendered");
    if (target.matches("[tuiSelect]")) {
      await chooseTaigaOption(fixture, target, value);
      return;
    }
    target.value = value;
    target.dispatchEvent(new Event("input"));
    await settle();
  };
  const openFilters = async () => {
    const button = part<HTMLButtonElement>("filters-button")!;
    button.focus();
    button.click();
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

describe("the Taiga UI Angular filters", () => {
  it("opens an anchored popover from the Filters button, and closes it", async () => {
    const { fixture, part, openFilters, settle } = await mount();
    const button = part<HTMLButtonElement>("filters-button");
    expect(button?.getAttribute("aria-expanded")).toBe("false");
    expect(part("filters-anchor")?.hasAttribute("aria-expanded")).toBe(false);
    await openFilters();
    expect(button?.getAttribute("aria-expanded")).toBe("true");
    expect(part("filters-anchor")?.hasAttribute("aria-expanded")).toBe(false);
    expect(part("filters-popover")).not.toBeNull();
    expect(part("filters-backdrop")).toBeNull();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await settle();
    expect(part("filters-popover")).toBeNull();
    expect(document.activeElement).toBe(button);
    await openFilters();
    await clickOutsideTaiga(fixture);
    expect(part("filters-popover")).toBeNull();
  });

  it("filters by text, and counts and chips what is set", async () => {
    const { part, parts, ids, field, type, openFilters } = await mount();
    await openFilters();
    await type(part("filter-input", field("Name")), "li");
    expect(ids()).toEqual(["3"]);
    expect(part("filters-count")?.textContent).toBe("1");
    expect(parts("chip")[0]?.textContent).toContain("Name");
    // Taiga's appearance paints the chip, on the element that is the chip.
    expect(parts("chip")[0]?.dataset.appearance).toBe("neutral");
    expect(part("filters-title")?.textContent).toContain("(1)");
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
    expect(boxes[1]!.disabled).toBe(false);
    boxes[1]!.click();
    await settle();
    expect(ids()).toEqual(["3"]);
    boxes[1]!.click();
    await settle();
    expect(ids()).toEqual(["1", "3"]);
  });

  it("maps native filter clearing to the binding's empty values", async () => {
    const { fixture, part, parts, ids, field, type, openFilters } =
      await mount();
    await openFilters();
    const textOperator = part<HTMLElement>("filter-operator", field("Name"))!;
    expect(taigaCleaner(textOperator)).toBeNull();
    const city = part<HTMLElement>("filter-select", field("City"))!;
    await chooseTaigaOption(fixture, city, "Amman");
    expect(ids()).toEqual(["2"]);
    await clearTaigaSelection(fixture, city);
    expect(ids()).toEqual(["1", "2", "3"]);
    expect((city as HTMLInputElement).value).toBe("All");
    const active = part<HTMLElement>("filter-select", field("Active"))!;
    await chooseTaigaOption(fixture, active, "false");
    expect(ids()).toEqual(["2"]);
    await clearTaigaSelection(fixture, active);
    expect(ids()).toEqual(["1", "2", "3"]);
    const age = field("Age");
    const rangeOperator = part<HTMLElement>("filter-operator", age)!;
    await chooseTaigaOption(fixture, rangeOperator, "gt");
    expect((rangeOperator as HTMLInputElement).value).toBe("Greater than");
    await type(parts("filter-input", age)[0], "30");
    expect(ids()).toEqual(["1", "3"]);
    await clearTaigaSelection(fixture, rangeOperator);
    expect(ids()).toEqual(["1", "2", "3"]);
    const joined = field("Joined");
    await chooseTaigaOption(
      fixture,
      part<HTMLElement>("filter-operator", joined)!,
      "relative"
    );
    expect(part<HTMLInputElement>("filter-operator", joined)!.value).toBe(
      "Relative"
    );
    expect(
      taigaCleaner(parts<HTMLElement>("filter-input", joined)[0]!)
    ).toBeNull();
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
    const preset = parts<HTMLInputElement>("filter-input", joined)[0];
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
    const remove = parts<HTMLButtonElement>("chip-remove")[0]!;
    remove.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    remove.focus();
    remove.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
    remove.click();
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
    const tree = part<HTMLElement>("filter-tree");
    if (!tree) throw new Error("tree is not rendered");
    summary!.click();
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
    expect(panel?.tagName).toBe("TUI-DRAWER");
    expect(panel?.classList.contains("_overlay")).toBe(true);
    // A list opened from a field in it is drawn after it, at no level either.
    expect(panel?.style.zIndex).toBe("");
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
    part("filters-panel")!.click();
    await settle();
    expect(part("filters-panel")).toBeNull();
    await openFilters();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await settle();
    expect(part("filters-panel")).toBeNull();
  });

  it("reads the native drawer host for focus and backdrop dismissal", async () => {
    const { part, openFilters, settle } = await mount(
      [filters(DEFS)],
      "drawer"
    );
    const trigger = part<HTMLButtonElement>("filters-button")!;
    trigger.focus();
    await openFilters();
    const panel = part("filters-panel")!;
    expect(panel.tagName).toBe("TUI-DRAWER");
    expect(document.activeElement).toBe(panel);

    part("filters-title")!.click();
    await settle();
    expect(part("filters-panel")).toBe(panel);

    panel.click();
    await settle();
    expect(part("filters-panel")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("lets a standalone native header filter use the built-in registry", async () => {
    @Component({
      imports: [AdaptHeaderFilterTrigger, AdaptTaigaRoot],
      template: `<adapt-taiga-root
        ><adapt-header-filter-trigger [props]="props()"
      /></adapt-taiga-root>`,
    })
    class StandaloneHeader {
      readonly source = injectFrontendData({
        data: PEOPLE,
        columns: COLUMNS,
        urlSync: false,
        forceMobile: false,
      });
      readonly table = injectDataTable({
        source: this.source,
        columns: COLUMNS,
        rowKey: (row: Person) => row.id,
      });
      readonly props = computed(() => ({
        def: { key: "name", type: "text" },
        labels: this.table.labels(),
        source: this.source(),
      }));
    }
    const fixture = TestBed.createComponent(StandaloneHeader);
    document.body.append(fixture.nativeElement);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const trigger = root.querySelector<HTMLButtonElement>(
      '[data-adapttable-part="filter-header-trigger"] button'
    )!;
    trigger.focus();
    trigger.click();
    await fixture.whenStable();
    const field = document.querySelector<HTMLInputElement>(
      '[data-adapttable-part="filter-input"]'
    )!;
    expect(field).not.toBeNull();
    field.value = "Ada";
    field.dispatchEvent(new Event("input"));
    await fixture.whenStable();
    expect(fixture.componentInstance.source().extra.name).toBe("Ada");
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    fixture.destroy();
  });

  it("puts a funnel on each filterable header", async () => {
    const { part, parts, ids, field, type, settle, element } = await mount([
      filters(DEFS),
      headerFilters(),
    ]);
    const triggers = parts<HTMLElement>("filter-header-trigger");
    expect(triggers).toHaveLength(3);
    const trigger = triggers[1];
    if (!trigger) throw new Error("trigger is not rendered");
    trigger.querySelector<HTMLButtonElement>("button")!.click();
    await settle();
    expect(part("filter-header-cell")).not.toBeNull();
    await type(part("filter-select", field("City")), "Amman");
    expect(ids()).toEqual(["2"]);
    expect(trigger.querySelector("button")?.hasAttribute("data-active")).toBe(
      true
    );
    element.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    document.body.dispatchEvent(
      new MouseEvent("pointerdown", { bubbles: true })
    );
    await settle();
  });

  it("keeps a portaled header checklist open while a native checkbox writes", async () => {
    const { fixture, parts, ids, settle } = await mount([
      filters<Person>([
        {
          key: "city",
          type: "multiSelect",
          options: [
            { value: "Dubai", label: "Dubai" },
            { value: "Amman", label: "Amman" },
          ],
        },
      ]),
      headerFilters(),
    ]);
    const trigger = parts<HTMLElement>(
      "filter-header-trigger"
    )[0]!.querySelector<HTMLButtonElement>("button")!;
    trigger.focus();
    trigger.click();
    await settle();
    const popupId = trigger.getAttribute("aria-controls")!;
    const panel = document.getElementById(popupId)!;
    expect(panel).not.toBeNull();
    expect(
      trigger
        .closest('[data-adapttable-part="filter-header-trigger"]')!
        .contains(panel)
    ).toBe(false);
    const checkbox = panel.querySelector<HTMLInputElement>(
      'input[type="checkbox"]'
    )!;
    expect(checkbox).not.toBeNull();
    checkbox.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    checkbox.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    checkbox.focus();
    checkbox.click();
    await settle();
    expect(checkbox.checked).toBe(true);
    expect(ids()).toEqual(["1", "3"]);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(popupId)).toBe(panel);
    await clickOutsideTaiga(fixture);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.getElementById(popupId)).toBeNull();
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

  it("leaves a consumed Escape to the focused field, then closes on the next Escape", async () => {
    const { part, openFilters, settle } = await mount(
      [filters(DEFS)],
      "drawer"
    );
    await openFilters();
    const panel = part("filters-panel")!;
    const field = panel.querySelector<HTMLInputElement>("input")!;
    field.focus();
    // A composed field may use Escape itself. Its prevented event must not
    // also dismiss the enclosing drawer.
    field.addEventListener("keydown", (event) => event.preventDefault(), {
      once: true,
    });
    const consumed = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    field.dispatchEvent(consumed);
    await settle();
    expect(consumed.defaultPrevented).toBe(true);
    expect(part("filters-panel")).toBe(panel);
    expect(document.activeElement).toBe(field);
    field.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
    );
    await settle();
    expect(part("filters-panel")).toBeNull();
    expect(document.activeElement).toBe(part("filters-button"));
  });

  it("leaves the drawer open on the Escape that closes a field's list", async () => {
    vi.stubGlobal(
      "CloseWatcher",
      class {
        readonly destroy = vi.fn();
      }
    );
    const { part, openFilters, settle } = await mount(
      [filters(DEFS)],
      "drawer"
    );
    await openFilters();
    const field =
      part("filters-panel")!.querySelector<HTMLInputElement>(
        '[role="combobox"]'
      )!;
    field.focus();
    field.click();
    await settle();
    expect(field.getAttribute("aria-expanded")).toBe("true");
    field.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
    );
    await settle();
    expect(part("filters-panel")).not.toBeNull();
    vi.unstubAllGlobals();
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

describe("filters select labels (Taiga UI Angular)", () => {
  it("offers the no-restriction option in the host's language", async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentRef.setInput("labels", { filterAll: "Tous" });
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    document.body.append(element);
    element
      .querySelector<HTMLButtonElement>('[data-taiga-part="filters-button"]')!
      .click();
    await fixture.whenStable();
    const city = [
      ...element.querySelectorAll<HTMLInputElement>(
        '[data-adapttable-part="filter-select"]'
      ),
    ][0]!;
    expect(
      (await taigaOptions(fixture, city)).map((option) =>
        option.textContent.trim()
      )
    ).toEqual(["Tous", "Dubai", "Amman"]);
    expect(city.value).toBe("Tous");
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
  it("opens the card above a low opener and leaves the side to Taiga otherwise", async () => {
    const { fixture, openFilters, settle } = await mount();
    const host = fixture.debugElement.query(By.directive(AdaptFilterPopover));
    const options = host
      .query(By.directive(TuiDropdownOptionsDirective))
      .injector.get(TuiDropdownOptionsDirective);
    const anchor = (host.nativeElement as HTMLElement).querySelector("span")!;
    const hitTest = Object.getOwnPropertyDescriptor(
      document,
      "elementFromPoint"
    );
    Object.defineProperty(document, "elementFromPoint", {
      configurable: true,
      value: () => anchor,
    });
    let top = window.innerHeight - 48;
    const measurement = vi
      .spyOn(anchor, "getBoundingClientRect")
      .mockImplementation(() =>
        DOMRect.fromRect({ x: 300, y: top, width: 100, height: 32 })
      );
    try {
      // The opener reaches its place on the page through layout, scroll or resize.
      window.dispatchEvent(new Event("resize"));
      await settle();
      await openFilters();
      expect(options.direction).toBe("top");
      top = 40;
      window.dispatchEvent(new Event("resize"));
      await settle();
      expect(options.direction).toBeNull();
      // A window too short for either side: the larger room stays below.
      const height = Object.getOwnPropertyDescriptor(window, "innerHeight");
      Object.defineProperty(window, "innerHeight", {
        configurable: true,
        value: 200,
      });
      try {
        top = 60;
        window.dispatchEvent(new Event("resize"));
        await settle();
        expect(options.direction).toBeNull();
      } finally {
        if (height) Object.defineProperty(window, "innerHeight", height);
      }
    } finally {
      measurement.mockRestore();
      if (hitTest) Object.defineProperty(document, "elementFromPoint", hitTest);
      else Reflect.deleteProperty(document, "elementFromPoint");
    }
  });

  it("measures the side afresh each time the card opens", async () => {
    const { fixture, openFilters, settle } = await mount();
    const host = fixture.debugElement.query(By.directive(AdaptFilterPopover));
    const options = host
      .query(By.directive(TuiDropdownOptionsDirective))
      .injector.get(TuiDropdownOptionsDirective);
    const anchor = (host.nativeElement as HTMLElement).querySelector("span")!;
    const hitTest = Object.getOwnPropertyDescriptor(
      document,
      "elementFromPoint"
    );
    Object.defineProperty(document, "elementFromPoint", {
      configurable: true,
      value: () => anchor,
    });
    // Low on the page while closed, then scrolled up before it is opened.
    let top = window.innerHeight - 48;
    const measurement = vi
      .spyOn(anchor, "getBoundingClientRect")
      .mockImplementation(() =>
        DOMRect.fromRect({ x: 300, y: top, width: 100, height: 32 })
      );
    try {
      await settle();
      expect(options.direction).toBeNull();
      top = 40;
      await openFilters();
      expect(options.direction).toBeNull();
    } finally {
      measurement.mockRestore();
      if (hitTest) Object.defineProperty(document, "elementFromPoint", hitTest);
      else Reflect.deleteProperty(document, "elementFromPoint");
    }
  });

  it("uses above-origin room for a low opener and updates to below room on scroll", async () => {
    const { fixture, part, openFilters, settle } = await mount();
    const host = fixture.debugElement.query(By.directive(AdaptFilterPopover));
    const anchor = (host.nativeElement as HTMLElement).querySelector("span")!;
    // jsdom has no hit testing; the measured opener remains unobscured here.
    const hitTest = Object.getOwnPropertyDescriptor(
      document,
      "elementFromPoint"
    );
    Object.defineProperty(document, "elementFromPoint", {
      configurable: true,
      value: () => anchor,
    });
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
      expect(panel.style.maxHeight).toBe("560px");
      top = window.innerHeight - 332;
      window.dispatchEvent(new Event("resize"));
      await settle();
      expect(panel.style.maxHeight).toBe("268px");
    } finally {
      measurement.mockRestore();
      if (hitTest) Object.defineProperty(document, "elementFromPoint", hitTest);
      else Reflect.deleteProperty(document, "elementFromPoint");
    }
  });
});
