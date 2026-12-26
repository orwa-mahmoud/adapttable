/**
 * Native header-filter controls: the same writes the React kit's header
 * harness covers, drawn through the compact row.
 */
import { type ExtraFilters, type FilterDef } from "@adapttable/angular";
import { defaultLabels } from "@adapttable/angular/adapter";
import {
  AdaptFilterHeaderControl,
  AdaptFilterHeaderRow,
} from "@adapttable/angular-unstyled/header-filters";
import { Component, computed, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, expect, it, vi } from "vitest";

import { filterHeaderRowTests } from "../../angular/test/kit/suites/filterHeaderRow";
import { kit } from "../testing/kit";

for (const test of filterHeaderRowTests(kit)) it(test.name, test.run);

interface Row {
  name: string;
  team: string;
  tags: string[];
  core: boolean;
  age: number;
  hired: string;
}

const DEFS: FilterDef<Row>[] = [
  { key: "name", type: "text", label: "Name" },
  {
    key: "team",
    type: "select",
    label: "Team",
    options: [
      { value: "Core", label: "Core" },
      { value: "Web", label: "Web" },
    ],
  },
  {
    key: "tags",
    type: "multiSelect",
    label: "Tags",
    options: [
      { value: "a", label: "A" },
      { value: "b", label: "B" },
    ],
  },
  { key: "core", type: "boolean", label: "Core" },
  { key: "age", type: "numberRange", label: "Age" },
  { key: "hired", type: "dateRange", label: "Hired" },
];

const COLUMNS = [
  { key: "name" },
  { key: "team" },
  { key: "tags" },
  { key: "core" },
  { key: "age" },
  { key: "hired" },
];

function memory(extra: ReturnType<typeof signal<ExtraFilters>>) {
  return {
    get extra() {
      return extra();
    },
    setExtra: (key: string, value: ExtraFilters[string]) => {
      extra.update((prev) => ({ ...prev, [key]: value }));
    },
    setExtras: (patch: ExtraFilters) => {
      extra.update((prev) => ({ ...prev, ...patch }));
    },
    allFilteredRows: [] as Row[],
    facets: {},
  };
}

@Component({
  imports: [AdaptFilterHeaderRow],
  template: `
    <table>
      <thead>
        <adapt-filter-header-row
          [enabled]="enabled()"
          [columns]="columns"
          [defs]="defs"
          [source]="source()"
          [labels]="labels"
        />
      </thead>
    </table>
  `,
})
class RowHost {
  readonly labels = defaultLabels;
  readonly columns = COLUMNS;
  readonly defs = DEFS;
  readonly enabled = signal(true);
  readonly extra = signal<ExtraFilters>({});
  readonly source = computed(() => memory(this.extra));
}

@Component({
  imports: [AdaptFilterHeaderControl],
  template: `
    <adapt-filter-header-control
      [def]="def"
      [source]="source()"
      [labels]="labels"
    />
  `,
})
class ControlHost {
  readonly labels = defaultLabels;
  readonly def = DEFS[1]!;
  readonly extra = signal<ExtraFilters>({});
  readonly source = computed(() => memory(this.extra));
}

async function mountRow(prepare?: (host: RowHost) => void) {
  const fixture = TestBed.createComponent(RowHost);
  prepare?.(fixture.componentInstance);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  const labeled = (name: string) =>
    [...element.querySelectorAll<HTMLElement>("[aria-label]")].filter(
      (node) => node.getAttribute("aria-label") === name
    );
  return { fixture, element, labeled, host: fixture.componentInstance };
}

describe("AdaptFilterHeaderRow", () => {
  it("floats an open checklist above the table and closes it on Escape", async () => {
    const { element, labeled } = await mountRow();
    const trigger = labeled("Tags: Any").find(
      (node) => node.tagName === "SUMMARY"
    )!;
    const menu = trigger.closest("details")!;
    const list = element.querySelector<HTMLElement>(
      '[data-adapttable-part="filter-header-menu"]'
    )!;
    const showPopover = vi.fn();
    list.showPopover = showPopover;
    menu.open = true;
    menu.dispatchEvent(new Event("toggle"));
    expect(showPopover).toHaveBeenCalled();
    expect(list.getAttribute("popover")).toBe("manual");
    expect(list.style.position).toBe("fixed");
    expect(list.style.top).not.toBe("");
    list.querySelector("input")!.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      })
    );
    menu.dispatchEvent(new Event("toggle"));
    expect(menu.open).toBe(false);
    expect(list.hasAttribute("popover")).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it("writes every compact header widget", async () => {
    const { element, labeled, fixture } = await mountRow();
    expect(
      element.querySelector('[data-adapttable-part="filter-header-row"]')
    ).not.toBeNull();
    expect(
      element.querySelector('[data-adapttable-part="filter-header-input"]')
    ).not.toBeNull();
    expect(
      element.querySelector('[data-adapttable-part="filter-header-menu"]')
    ).not.toBeNull();

    const name = labeled("Name")[0] as HTMLInputElement;
    name.value = "Ada";
    name.dispatchEvent(new Event("input"));
    await fixture.whenStable();
    expect(name.value).toBe("Ada");

    const team = labeled("Team")[0] as HTMLSelectElement;
    team.value = "Web";
    team.dispatchEvent(new Event("change"));
    await fixture.whenStable();
    expect(team.value).toBe("Web");

    const tags = labeled("Tags: Any").find(
      (node) => node.tagName === "SUMMARY"
    );
    if (!tags) throw new Error("Tags filter trigger was not rendered");
    const box = (caption: string) => {
      const label = [...element.querySelectorAll("label")].find((node) =>
        node.textContent?.includes(caption)
      );
      return label?.querySelector("input");
    };
    const first = box("A");
    const second = box("B");
    if (!first || !second) throw new Error("tag checkboxes are not rendered");
    first.checked = true;
    first.dispatchEvent(new Event("change"));
    await fixture.whenStable();
    second.checked = true;
    second.dispatchEvent(new Event("change"));
    await fixture.whenStable();
    expect(tags.textContent).toContain("2");

    const core = labeled("Core")[0] as HTMLSelectElement;
    core.value = "true";
    core.dispatchEvent(new Event("change"));
    await fixture.whenStable();
    expect(core.value).toBe("true");

    const age = labeled("Age")[0] as HTMLInputElement;
    age.value = "30";
    age.dispatchEvent(new Event("input"));
    await fixture.whenStable();
    expect(age.value).toBe("30");

    const hired = labeled("Hired")[0] as HTMLInputElement;
    hired.value = "2024-01-01";
    hired.dispatchEvent(new Event("input"));
    await fixture.whenStable();
    expect(hired.value).toBe("2024-01-01");
  });

  it("renders a lone header control", async () => {
    const fixture = TestBed.createComponent(ControlHost);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const select = (fixture.nativeElement as HTMLElement).querySelector(
      "select"
    );
    if (!select) throw new Error("Team filter is not rendered");
    select.value = "Core";
    select.dispatchEvent(new Event("change"));
    await fixture.whenStable();
    expect(select.value).toBe("Core");
  });
});
