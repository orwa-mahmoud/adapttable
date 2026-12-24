// @vitest-environment jsdom
import "@angular/compiler";

/**
 * The unstyled table hydrating over its server render: the browser adopts
 * the server's elements, starts from the same URL state, and answers the
 * reader.
 *
 * Runs under `vitest.ssr.config.ts`, in a browser window but with no browser
 * testing platform, so the server platform can render first.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import type { ColumnDef } from "@adapttable/angular";
import { standardFeatures } from "@adapttable/angular-unstyled/preset";
import { rowActions } from "@adapttable/angular-unstyled/row-actions";
import { virtualize } from "@adapttable/angular-unstyled/virtualize";
import {
  afterNextRender,
  Component,
  provideEnvironmentInitializer,
  provideZonelessChangeDetection,
  type Type,
} from "@angular/core";
import {
  bootstrapApplication,
  provideClientHydration,
} from "@angular/platform-browser";
import {
  provideServerRendering,
  renderApplication,
} from "@angular/platform-server";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from "vitest";

import { WINDOW_ROW_THRESHOLDS } from "../../angular/test/kit/core";
import { AdaptDataTable } from "./dataTable";

interface City {
  id: string;
  name: string;
}

const CITIES: City[] = [
  { id: "1", name: "Amman" },
  { id: "2", name: "Dubai" },
  { id: "3", name: "Irbid" },
];

const COLUMNS: ColumnDef<City>[] = [
  { key: "name", header: "City", sortable: true, accessor: (row) => row.name },
];

@Component({
  selector: "app-root",
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="cities"
      [columns]="columns"
      [rowKey]="rowKey"
      [defaults]="{ limit: 2 }"
      [forceMobile]="false"
      [features]="features"
    />
  `,
})
class App {
  readonly cities = CITIES;
  readonly columns = COLUMNS;
  readonly rowKey = (row: City) => row.id;
  readonly features = [
    ...standardFeatures<City>({ filters: [] }),
    virtualize({ estimateRowSize: 40 }),
  ];
}

/** Rows a table windows from here: enough to scroll, few enough to draw twice. */
const WINDOWED_FROM = 100;
const MANY: City[] = Array.from({ length: WINDOWED_FROM }, (_, index) => ({
  id: String(index),
  name: `City ${String(index)}`,
}));

/** A table long enough to window its rows without being asked. */
@Component({
  selector: "app-root",
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="cities"
      [columns]="columns"
      [rowKey]="rowKey"
      [forceMobile]="false"
      paginationMode="infinite"
      [defaults]="{ limit: cities.length }"
    />
  `,
})
class LongApp {
  readonly cities = MANY;
  readonly columns = COLUMNS;
  readonly rowKey = (row: City) => row.id;
}

/** A table whose row actions sit behind a menu button. */
@Component({
  selector: "app-root",
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="cities"
      [columns]="columns"
      [rowKey]="rowKey"
      [forceMobile]="false"
      [features]="features"
    />
  `,
})
class MenuApp {
  readonly cities = CITIES;
  readonly columns = COLUMNS;
  readonly rowKey = (row: City) => row.id;
  readonly features = [
    rowActions<City>(
      [{ key: "visit", label: "Visit", onClick: () => undefined }],
      {
        layout: "menu",
      }
    ),
  ];
}

/**
 * The app's hydration providers. Angular picks the server's or the browser's
 * half when they are created, so each render creates its own.
 */
const hydration = () => [
  provideZonelessChangeDetection(),
  provideClientHydration(),
];

const rows = () => [
  ...document.querySelectorAll('[data-adapttable-part="row"]'),
];
const names = () => rows().map((row) => row.textContent?.trim());

// The inline event-dispatch contract an Angular CLI app's index.html
// carries, which records the reader's clicks until hydration replays them.
const CONTRACT = readFileSync(
  createRequire(import.meta.url).resolve(
    "@angular/core/event-dispatch-contract.min.js"
  ),
  "utf8"
);
/** Where the contract keeps the events it recorded, per application. */
const EARLY_EVENTS = "_ejsas";
const SHELL = `<html><head></head><body><script id="ng-event-dispatch-contract">${CONTRACT}</script><app-root></app-root></body></html>`;

/** Load the server's page at `url`, running its scripts as the browser would. */
async function loadServerPage(
  url: string,
  component: Type<unknown> = App
): Promise<void> {
  const html = await renderApplication(
    (context) =>
      bootstrapApplication(
        component,
        { providers: [...hydration(), provideServerRendering()] },
        context
      ),
    { document: SHELL, url }
  );
  history.replaceState(null, "", url);
  const page = new DOMParser().parseFromString(html, "text/html");
  const body = document.importNode(page.body, true);
  for (const parsed of body.querySelectorAll("script:not([type])")) {
    const script = document.createElement("script");
    script.textContent = parsed.textContent;
    parsed.replaceWith(script);
  }
  document.body.replaceWith(body);
  // The page's scripts run in jsdom's own window; Vitest's `window` is the
  // test's global, so hand the recorded early events across.
  Reflect.set(
    globalThis,
    EARLY_EVENTS,
    Reflect.get(jsdomWindow(), EARLY_EVENTS)
  );
}

/** The window jsdom runs the page's scripts in. */
function jsdomWindow(): object {
  const dom: unknown = Reflect.get(globalThis, "jsdom");
  const window: unknown =
    typeof dom === "object" && dom !== null
      ? Reflect.get(dom, "window")
      : undefined;
  if (typeof window !== "object" || window === null) {
    throw new Error("The hydration spec runs in Vitest's jsdom environment.");
  }
  return window;
}

beforeEach(() => {
  vi.spyOn(console, "error");
});

afterEach(() => {
  try {
    expect(console.error).not.toHaveBeenCalled();
  } finally {
    vi.restoreAllMocks();
    history.replaceState(null, "", "/");
    document.body.replaceChildren();
    Reflect.deleteProperty(globalThis, EARLY_EVENTS);
  }
});

describe("the unstyled Angular table hydrating over its server render", () => {
  it("adopts the server's rows, starts from the same page, and answers the reader", async () => {
    await loadServerPage("/cities?page=2");
    const serverRow = rows()[0];
    expect(names()).toEqual(["Irbid"]);
    const app = await bootstrapApplication(App, { providers: hydration() });
    await app.whenStable();
    expect(console.error).not.toHaveBeenCalled();
    // Hydration keeps the server's elements rather than drawing new ones.
    expect(rows()[0]).toBe(serverRow);
    expect(names()).toEqual(["Irbid"]);

    document
      .querySelector<HTMLButtonElement>('[data-adapttable-part="page-prev"]')!
      .click();
    await app.whenStable();
    expect(names()).toEqual(["Amman", "Dubai"]);
    expect(new URLSearchParams(location.search).get("page")).toBeNull();
    app.destroy();
  });

  it("replays a click the reader made before the table hydrated", async () => {
    await loadServerPage("/cities?page=2");
    document
      .querySelector<HTMLButtonElement>('[data-adapttable-part="page-prev"]')!
      .click();
    expect(names()).toEqual(["Irbid"]);

    const app = await bootstrapApplication(App, { providers: hydration() });
    await app.whenStable();
    await vi.waitFor(() => {
      expect(names()).toEqual(["Amman", "Dubai"]);
    });
    app.destroy();
  });

  it("keeps the requested page size selected before and after hydration", async () => {
    await loadServerPage("/cities?limit=25");
    const select = document.querySelector<HTMLSelectElement>(
      '[data-adapttable-part="rows-per-page"]'
    )!;
    // Vitest aliases defaultView to its global, whose Event SSR replaces.
    const browser = jsdomWindow() as Window & typeof globalThis;
    expect(select.options[0]?.value).toBe("2");
    expect(select.value).toBe("25");
    expect(
      [...select.options]
        .filter((option) => option.hasAttribute("selected"))
        .map((option) => option.value)
    ).toEqual(["25"]);

    const app = await bootstrapApplication(App, { providers: hydration() });
    try {
      await app.whenStable();
      expect(
        document.querySelector('[data-adapttable-part="rows-per-page"]')
      ).toBe(select);
      expect(select.value).toBe("25");

      select.value = "10";
      select.dispatchEvent(new browser.Event("change"));
      await app.whenStable();
      expect(select.value).toBe("10");
      expect(new URLSearchParams(location.search).get("limit")).toBe("10");

      history.replaceState(null, "", "/cities?limit=50");
      browser.dispatchEvent(new browser.PopStateEvent("popstate"));
      await app.whenStable();
      expect(select.value).toBe("50");
      expect([...select.selectedOptions].map((option) => option.value)).toEqual(
        ["50"]
      );
    } finally {
      app.destroy();
    }
  });

  it("keeps every row the server sent of a table long enough to window", async () => {
    const thresholds = WINDOW_ROW_THRESHOLDS.angular;
    const measured = thresholds.desktop;
    onTestFinished(() => {
      thresholds.desktop = measured;
    });
    thresholds.desktop = WINDOWED_FROM;
    await loadServerPage("/cities", LongApp);
    const server = rows();
    expect(server).toHaveLength(MANY.length);
    let first: Element[] | undefined;
    const app = await bootstrapApplication(LongApp, {
      providers: [
        ...hydration(),
        provideEnvironmentInitializer(() => {
          afterNextRender(() => {
            first = rows();
          });
        }),
      ],
    });
    await app.whenStable();
    expect(console.error).not.toHaveBeenCalled();
    expect(first).toHaveLength(server.length);
    expect(first!.every((row, index) => row === server[index])).toBe(true);
    app.destroy();
  });

  it("draws the items of a row menu opened before the table hydrated", async () => {
    await loadServerPage("/cities", MenuApp);
    const menu = document.querySelector<HTMLDetailsElement>(
      '[data-adapttable-part="row-actions-menu"]'
    )!;
    menu.open = true;
    // Its toggle event is over before the application starts.
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(menu.textContent).not.toContain("Visit");

    const app = await bootstrapApplication(MenuApp, { providers: hydration() });
    await app.whenStable();
    await vi.waitFor(() => {
      expect(menu.isConnected).toBe(true);
      expect(menu.textContent).toContain("Visit");
    });
    app.destroy();
  });
});
