/** What a table says, and draws, without a feature it was given options for. */
import {
  ADAPTTABLE_URL_ADAPTER,
  type AdaptTableFeature,
  extendFeature,
} from "@adapttable/angular";
import { slotRender, STATUS_BAR } from "@adapttable/angular/adapter";
import { AdaptDataTable } from "@adapttable/angular-unstyled";
import { bulkActions } from "@adapttable/angular-unstyled/bulk-actions";
import { cards } from "@adapttable/angular-unstyled/cards";
import { editing } from "@adapttable/angular-unstyled/editing";
import { filters } from "@adapttable/angular-unstyled/filters";
import { grouping } from "@adapttable/angular-unstyled/grouping";
import { headerFilters } from "@adapttable/angular-unstyled/header-filters";
import { rowActions } from "@adapttable/angular-unstyled/row-actions";
import { rowPinning } from "@adapttable/angular-unstyled/row-pinning";
import { search } from "@adapttable/angular-unstyled/search";
import { selection } from "@adapttable/angular-unstyled/selection";
import { selectionStats } from "@adapttable/angular-unstyled/selection-stats";
import {
  AdaptStatusBarLive,
  statusBar,
} from "@adapttable/angular-unstyled/status-bar";
import { urlState } from "@adapttable/angular-unstyled/url-state";
import { createMemoryAdapter } from "@adapttable/core";
import { resetDevWarnings } from "@adapttable/core/binding";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { columnSelectionCheckbox, feature } from "../features/factories";
import { rowPinning as unboundPinning } from "../features/rowPinning";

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

describe("a table without editing()", () => {
  const columns = [{ key: "name", editable: true }];

  it("names the feature an editable column needs", async () => {
    await mount({ columns });
    expect(noticesFor("editing")).toHaveLength(1);
    expect(noticesFor("editing")[0]).toContain("`editable`");
  });

  it("says nothing with the feature", async () => {
    await mount({ columns }, [editing(vi.fn())]);
    expect(noticesFor("editing")).toEqual([]);
  });

  it("prints that editing is off in a strip", async () => {
    const { parts } = await mount({ columns }, [selectionStats()]);
    expect(
      parts("status-item").map((item) => item.getAttribute("data-status"))
    ).toEqual(["edit-without-writer"]);
  });
});

describe("a status strip filled without statusBar()", () => {
  const strip = slotRender(STATUS_BAR, () => AdaptStatusBarLive);
  const aboutStrip = () =>
    warned.mock.calls.filter(([text]) => String(text).includes("status strip"));

  it("draws nothing and names the features that bring its figures", async () => {
    const { parts } = await mount({}, [{ id: "own", renders: [strip] }]);
    expect(parts("status-bar")).toHaveLength(0);
    expect(aboutStrip()).toHaveLength(1);
  });

  it.each([
    ["statusBar()", statusBar()],
    ["the option", extendFeature(feature("own", { statusBar: true }), [strip])],
  ])("counts the rows with %s", async (_name, composed) => {
    const { parts } = await mount({}, [composed]);
    expect(parts("status-item")[0]?.textContent).toContain("2");
    expect(aboutStrip()).toEqual([]);
  });
});

describe("a row detail set without rowDetail()", () => {
  it("opens no row and names the feature", async () => {
    const { parts } = await mount({}, [
      {
        id: "row-detail",
        apply: () => ({
          renderRowDetail: AdaptStatusBarLive,
          defaultExpandedRowIds: ["1"],
        }),
      },
    ]);
    expect(parts("detail-cell")).toHaveLength(0);
    expect(
      warned.mock.calls.filter(([text]) => String(text).includes("rowDetail()"))
    ).toHaveLength(1);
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

describe("a table without the kit's selection()", () => {
  const actions = [{ key: "archive", label: "Archive", onClick: vi.fn() }];

  it("draws no checkbox for selected ids, and names the feature", async () => {
    const { fixture, parts } = await mount({}, [
      feature("mine", { selectable: true, selectedIds: ["1"] }),
    ]);
    expect(parts("row")).toHaveLength(2);
    expect(parts("checkbox")).toHaveLength(0);
    const [notice] = noticesFor("selection");
    expect(notice).toContain("`selectable`, `selectedIds`");
    expect(notice).toContain("`/selection`");
    fixture.componentRef.setInput("features", [
      selection({ selectedIds: ["1"] }),
    ]);
    await fixture.whenStable();
    expect(parts("checkbox")).toHaveLength(3);
    expect(
      parts("checkbox").map((box) => (box as HTMLInputElement).checked)
    ).toEqual([false, true, false]);
  });

  it("names bulkActions() for bulk actions of a patch", async () => {
    await mount({}, [feature("mine", { bulkActions: actions })]);
    const [notice] = noticesFor("bulkActions");
    expect(notice).toContain("`/bulk-actions`");
    expect(noticesFor("selection")).toEqual([]);
  });

  it("says nothing for bulkActions(), or for column checkboxes", async () => {
    const { parts } = await mount({}, [bulkActions(actions)]);
    expect(parts("checkbox")).toHaveLength(3);
    await mount({}, [columnSelectionCheckbox()]);
    expect(noticesFor("selection")).toEqual([]);
    expect(noticesFor("bulkActions")).toEqual([]);
  });
});

describe("a table without the kit's rowActions()", () => {
  const actions = [{ key: "open", label: "Open", onClick: vi.fn() }];
  const renderRowActions = vi.fn(() => "Mine");

  it("draws no actions, and names the feature once", async () => {
    const { fixture, parts } = await mount({ renderRowActions }, [
      { id: "mine", apply: () => ({ rowActions: actions }) },
    ]);
    expect(parts("row")).toHaveLength(2);
    expect(parts("actions-header")).toHaveLength(0);
    const notices = noticesFor("rowActions");
    expect(notices).toHaveLength(1);
    expect(notices[0]).toContain("`rowActions`, `renderRowActions`");
    expect(notices[0]).toContain("`/row-actions`");
    fixture.componentRef.setInput("renderRowActions", undefined);
    fixture.componentRef.setInput("features", [rowActions(actions)]);
    await fixture.whenStable();
    expect(parts("action-button")).toHaveLength(2);
  });

  it("draws pin actions with the kit's rowPinning(), and names it without", async () => {
    const { parts } = await mount({ renderRowActions: undefined }, [
      rowPinning(),
    ]);
    expect(parts("action-button").length).toBeGreaterThan(0);
    expect(noticesFor("rowPinning")).toEqual([]);
    expect(noticesFor("rowActions")).toEqual([]);
    await mount({}, [unboundPinning()]);
    expect(noticesFor("rowPinning")[0]).toContain("`/row-pinning`");
  });
});

describe("a table without grouping()", () => {
  const defaults = { groupBy: ["name"] };

  it("draws flat rows for a source that asks for groups, and names the feature once", async () => {
    const { parts } = await mount({ defaults });
    expect(parts("row")).toHaveLength(2);
    expect(parts("group-toggle")).toHaveLength(0);
    const notices = noticesFor("grouping");
    expect(notices).toHaveLength(1);
    expect(notices[0]).toContain("`source.groupBy`");
    expect(notices[0]).toContain("`/grouping`");
  });

  it("says nothing for a source without groups, or with the feature", async () => {
    await mount({});
    await mount({ defaults }, [grouping("name")]);
    expect(noticesFor("grouping")).toEqual([]);
  });
});

describe("a table without urlState()", () => {
  const provide = (search: string) => {
    const adapter = createMemoryAdapter(search);
    TestBed.configureTestingModule({
      providers: [{ provide: ADAPTTABLE_URL_ADAPTER, useValue: adapter }],
    });
    return adapter;
  };
  const names = (rows: readonly Element[]) =>
    rows.map((row) => row.textContent?.trim());

  it("keeps its view in memory, and names the feature for a provided adapter", async () => {
    const adapter = provide("q=Grace");
    const { fixture, parts } = await mount({});
    expect(names(parts("row"))).toEqual(["Ada", "Grace"]);
    (parts("sort-button")[0] as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(parts("header-cell")[0]?.getAttribute("aria-sort")).toBe(
      "ascending"
    );
    expect(adapter.getSearch()).toBe("q=Grace");
    const [notice, ...others] = noticesFor("urlState");
    expect(others).toEqual([]);
    expect(notice).toContain("`ADAPTTABLE_URL_ADAPTER`");
    expect(notice).toContain("`/url-state`");
  });

  it("reads and writes the address once the feature arrives, and leaves it with the feature", async () => {
    const adapter = provide("left.q=Grace");
    const { fixture, parts } = await mount({}, [urlState({ key: "left" })]);
    expect(noticesFor("urlState")).toEqual([]);
    expect(names(parts("row"))).toEqual(["Grace"]);
    (parts("sort-button")[0] as HTMLButtonElement).click();
    await fixture.whenStable();
    const written = new URLSearchParams(adapter.getSearch());
    expect(written.get("left.sort")).toBe("name:asc");
    fixture.componentRef.setInput("features", []);
    await fixture.whenStable();
    expect(names(parts("row"))).toEqual(["Ada", "Grace"]);
    expect(new URLSearchParams(adapter.getSearch()).get("left.q")).toBe(
      "Grace"
    );
  });
});

describe("a table without filters()", () => {
  const columns = [{ key: "name", filter: "text" }];

  it("names the feature a column's filter needs", async () => {
    await mount({ columns });
    expect(noticesFor("filters")).toHaveLength(1);
    expect(noticesFor("filters")[0]).toContain("`/filters`");
  });

  it("filters from the header alone, with no button", async () => {
    const { parts } = await mount({ columns }, [headerFilters()]);
    expect(noticesFor("filters")).toEqual([]);
    expect(parts("filters-button")).toHaveLength(0);
  });

  it("draws the button once the feature arrives", async () => {
    const { fixture, parts } = await mount({ columns });
    expect(parts("filters-button")).toHaveLength(0);
    fixture.componentRef.setInput("features", [filters()]);
    await fixture.whenStable();
    expect(parts("filters-button")).toHaveLength(1);
  });

  it("names the feature for definitions with nothing to draw the button", async () => {
    await mount({}, [
      headerFilters(),
      feature("mine", { filters: [{ key: "name", type: "text" }] }),
    ]);
    expect(noticesFor("filters")[0]).toContain(
      "without the `filters()` feature: `filters`"
    );
  });
});
