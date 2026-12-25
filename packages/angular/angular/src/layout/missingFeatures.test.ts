/** What a table says, and draws, without a feature it was given options for. */
import type { AdaptTableFeature } from "@adapttable/angular";
import { AdaptDataTable } from "@adapttable/angular-unstyled";
import { cards } from "@adapttable/angular-unstyled/cards";
import { search } from "@adapttable/angular-unstyled/search";
import { resetDevWarnings } from "@adapttable/core/binding";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

interface Person {
  id: string;
  name: string;
}

const warned = vi.fn();

beforeEach(() => {
  resetDevWarnings();
  warned.mockReset();
  vi.spyOn(console, "warn").mockImplementation(warned);
});

afterEach(() => {
  document.body.replaceChildren();
});

/** The plain table with some inputs, and what it warned about. */
async function mount(
  inputs: Readonly<Record<string, unknown>>,
  features: readonly AdaptTableFeature[] = []
) {
  const fixture = TestBed.createComponent(AdaptDataTable<Person>);
  const all = {
    data: [
      { id: "1", name: "Ada" },
      { id: "2", name: "Grace" },
    ],
    columns: [{ key: "name", sortable: true }],
    rowKey: (row: Person) => row.id,
    urlSync: false,
    features,
    ...inputs,
  };
  for (const [name, value] of Object.entries(all))
    fixture.componentRef.setInput(name, value);
  document.body.append(fixture.nativeElement as HTMLElement);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    parts: (name: string) => [
      ...root.querySelectorAll(`[data-adapttable-part="${name}"]`),
    ],
  };
}

/** The notices that name a feature. */
const noticesFor = (feature: string): string[] =>
  warned.mock.calls
    .map(([text]) => String(text))
    .filter((text) => text.includes(`\`${feature}()\``));

describe("a table without cards()", () => {
  it("draws the rows in the table on a phone, and names the feature once", async () => {
    const { fixture, parts } = await mount({
      forceMobile: true,
      columns: [{ key: "name", sortable: true, mobileLabel: "Person" }],
    });
    expect(parts("table")).toHaveLength(1);
    expect(parts("row")).toHaveLength(2);
    expect(parts("cards")).toHaveLength(0);
    expect(parts("sort-select")).toHaveLength(0);
    fixture.componentRef.setInput("rowKey", (row: Person) => row.id);
    await fixture.whenStable();
    const notices = noticesFor("cards");
    expect(notices).toHaveLength(1);
    expect(notices[0]).toContain("`forceMobile`, `mobileLabel`");
    expect(notices[0]).toContain("`/cards`");
  });

  it("says nothing when nothing needs the cards", async () => {
    await mount({ forceMobile: false });
    expect(noticesFor("cards")).toEqual([]);
  });

  it("draws the cards once the feature arrives", async () => {
    const { fixture, parts } = await mount({ forceMobile: true });
    fixture.componentRef.setInput("features", [cards()]);
    await fixture.whenStable();
    expect(parts("card")).toHaveLength(2);
    expect(parts("table")).toHaveLength(0);
    expect(parts("sort-select")).toHaveLength(1);
  });
});

describe("a table without search()", () => {
  it("draws no box, still answers a search, and names the feature", async () => {
    const { parts } = await mount({
      searchPlaceholder: "Find a person",
      defaults: { search: "Grace" },
    });
    expect(parts("search")).toHaveLength(0);
    expect(parts("row").map((row) => row.textContent?.trim())).toEqual([
      "Grace",
    ]);
    const [notice, ...others] = noticesFor("search");
    expect(others).toEqual([]);
    expect(notice).toContain("`searchPlaceholder`, `defaults.search`");
    expect(notice).toContain("`/search`");
  });

  it("clears a search from the empty view", async () => {
    const { fixture, parts } = await mount({ defaults: { search: "zz" } });
    expect(parts("row")).toHaveLength(0);
    (parts("empty-clear")[0] as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(parts("row")).toHaveLength(2);
  });

  it("draws the box once the feature arrives, and none when it is turned off", async () => {
    const { fixture, parts } = await mount({});
    expect(noticesFor("search")).toEqual([]);
    fixture.componentRef.setInput("features", [search()]);
    await fixture.whenStable();
    expect(parts("search")).toHaveLength(1);
    fixture.componentRef.setInput("searchable", false);
    await fixture.whenStable();
    expect(parts("search")).toHaveLength(0);
  });
});
