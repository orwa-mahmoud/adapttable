import { type AdaptTableFeature, type ColumnDef } from "@adapttable/angular";
import { columnMenu } from "@adapttable/taiga-ui/column-menu";
import { fullscreen } from "@adapttable/taiga-ui/fullscreen";
import { savedViews } from "@adapttable/taiga-ui/saved-views";
import { Component, input } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { toolbarTests } from "../../angular/test/kit/suites/toolbar";
import { kit } from "../testing/kit";
import { AdaptDataTable } from "./dataTable";

for (const test of toolbarTests(kit)) it(test.name, test.run);

interface City {
  id: string;
  name: string;
}

const CITIES: City[] = [
  { id: "1", name: "Dubai" },
  { id: "2", name: "Amman" },
  { id: "3", name: "Cairo" },
];

const COLUMNS: ColumnDef<City>[] = [
  { key: "name", sortable: true, accessor: (row) => row.name },
];

@Component({
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="data"
      [columns]="columns"
      [rowKey]="rowKey"
      [urlSync]="false"
      [forceMobile]="false"
      [features]="features()"
    />
  `,
})
class Host {
  readonly features = input<readonly AdaptTableFeature[]>([]);
  readonly data = CITIES;
  readonly columns = COLUMNS;
  readonly rowKey = (row: City) => row.id;
}

async function mount(features: readonly AdaptTableFeature[]) {
  const fixture = TestBed.createComponent(Host);
  fixture.componentRef.setInput("features", features);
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
  return {
    fixture,
    element,
    part,
    parts,
    ids,
    settle: () => fixture.whenStable(),
  };
}

afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

describe("the Taiga UI Angular toolbar controls", () => {
  it("opens its menus while the table is fullscreen", async () => {
    const shown: Element[] = [];
    Object.defineProperty(document, "fullscreenEnabled", {
      configurable: true,
      value: true,
    });
    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      get: () => shown.at(-1) ?? null,
    });
    HTMLElement.prototype.requestFullscreen = function request(
      this: HTMLElement
    ) {
      shown.push(this);
      document.dispatchEvent(new Event("fullscreenchange"));
      return Promise.resolve();
    };
    onTestFinished(() => {
      Reflect.deleteProperty(document, "fullscreenEnabled");
      Reflect.deleteProperty(document, "fullscreenElement");
      Reflect.deleteProperty(HTMLElement.prototype, "requestFullscreen");
    });
    const { part, settle } = await mount([columnMenu(), fullscreen()]);
    part<HTMLButtonElement>("fullscreen-toggle")!.click();
    await settle();
    part<HTMLButtonElement>("column-menu-button")!.click();
    await settle();
    const panel = part("column-menu-panel", document);
    expect(panel).not.toBeNull();
    expect(shown[0]?.contains(panel)).toBe(true);
  });

  it("closes the views on Escape, back on its button", async () => {
    const { part, settle } = await mount([
      savedViews({ storageKey: "esc-views", storage: null }),
    ]);
    const trigger = part<HTMLButtonElement>("views-button")!;
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    trigger.focus();
    trigger.click();
    await settle();
    expect(part("views-panel")).not.toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    part<HTMLInputElement>("views-input")!.focus();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await settle();
    expect(part("views-panel")).toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger);
    trigger.click();
    await settle();
    expect(part("views-panel")).not.toBeNull();
    trigger.click();
    await settle();
    expect(part("views-panel")).toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("saves the current view under a name, and applies it later", async () => {
    const { part, parts, ids, settle } = await mount([
      savedViews({ storageKey: "cities-views", storage: null }),
    ]);
    const open = async () => {
      part<HTMLButtonElement>("views-button")!.click();
      await settle();
    };
    part<HTMLButtonElement>("sort-button")!.click();
    await settle();
    expect(ids()).toEqual(["2", "3", "1"]);
    await open();
    const input = part<HTMLInputElement>("views-input");
    if (!input) throw new Error("input is not rendered");
    expect(part<HTMLButtonElement>("views-save")?.disabled).toBe(true);
    input.value = "By name";
    input.dispatchEvent(new Event("input"));
    await settle();
    part<HTMLButtonElement>("views-save")!.click();
    await settle();
    expect(parts("views-item").map((item) => item.textContent?.trim())).toEqual(
      ["By name"]
    );
    // Clear the sort, then bring it back from the view.
    part<HTMLButtonElement>("sort-button")!.click();
    part<HTMLButtonElement>("sort-button")!.click();
    await settle();
    expect(ids()).toEqual(["1", "2", "3"]);
    if (!part("views-panel")) await open();
    part<HTMLButtonElement>("views-item")!.click();
    await settle();
    expect(ids()).toEqual(["2", "3", "1"]);
    expect(part("views-panel")).toBeNull();
    await open();
    part<HTMLButtonElement>("views-delete")!.click();
    await settle();
    expect(parts("views-item")).toEqual([]);
  });
});
