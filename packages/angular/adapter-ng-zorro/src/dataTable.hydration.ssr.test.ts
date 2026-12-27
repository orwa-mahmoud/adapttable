// @vitest-environment jsdom
import "@angular/compiler";

/**
 * The NG-ZORRO table hydrating over its server render: the browser adopts
 * the server's elements, starts from the same URL state, and answers the
 * reader.
 *
 * Runs under `vitest.ssr.config.ts`, in a browser window but with no browser
 * testing platform, so the server platform can render first.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import type { ColumnDef } from "@adapttable/angular";
import { commandPalette } from "@adapttable/ng-zorro/command-palette";
import { standardFeatures } from "@adapttable/ng-zorro/preset";
import { virtualize } from "@adapttable/ng-zorro/virtualize";
import {
  Component,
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
import { afterEach, describe, expect, it, vi } from "vitest";

import { kitSelector } from "../testUtils";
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

/** A table whose command palette the page opens at once. */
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
class PaletteApp {
  readonly cities = CITIES;
  readonly columns = COLUMNS;
  readonly rowKey = (row: City) => row.id;
  readonly features = [
    commandPalette({ open: true, onOpenChange: () => undefined }),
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

afterEach(() => {
  vi.restoreAllMocks();
  history.replaceState(null, "", "/");
  document.body.replaceChildren();
  Reflect.deleteProperty(globalThis, EARLY_EVENTS);
});

describe("the NG-ZORRO table hydrating over its server render", () => {
  it("adopts the server's rows, starts from the same page, and answers the reader", async () => {
    await loadServerPage("/cities?page=2");
    const serverRow = rows()[0];
    expect(names()).toEqual(["Irbid"]);
    const filterLabel = () =>
      document
        .querySelector(kitSelector("filters-button"))
        ?.querySelector("span:last-of-type");
    const pageLabel = () =>
      document.querySelector(
        'nz-pagination button[aria-current="page"] > span'
      );
    const serverFilterLabel = filterLabel();
    const serverPageLabel = pageLabel();
    expect(serverFilterLabel?.textContent).toBe("Filters");
    expect(serverPageLabel?.textContent).toBe("2");
    const errors: unknown[] = [];
    vi.spyOn(console, "error").mockImplementation((...args) => {
      errors.push(args);
    });

    const app = await bootstrapApplication(App, { providers: hydration() });
    try {
      await app.whenStable();
      expect(errors).toEqual([]);
      // Labels are authored elements, so NG-ZORRO need not insert spans
      // outside Angular's template and invalidate the hydration structure.
      expect(filterLabel()).toBe(serverFilterLabel);
      expect(pageLabel()).toBe(serverPageLabel);
      // Hydration keeps the server's elements rather than drawing new ones.
      expect(rows()[0]).toBe(serverRow);
      expect(names()).toEqual(["Irbid"]);

      document
        .querySelector<HTMLButtonElement>(kitSelector("page-prev"))!
        .click();
      await app.whenStable();
      expect(names()).toEqual(["Amman", "Dubai"]);
      expect(new URLSearchParams(location.search).get("page")).toBeNull();
    } finally {
      app.destroy();
    }
  });

  it("replays a click the reader made before the table hydrated", async () => {
    await loadServerPage("/cities?page=2");
    document
      .querySelector<HTMLButtonElement>(kitSelector("page-prev"))!
      .click();
    expect(names()).toEqual(["Irbid"]);
    const errors: unknown[] = [];
    vi.spyOn(console, "error").mockImplementation((...args) => {
      errors.push(args);
    });

    const app = await bootstrapApplication(App, { providers: hydration() });
    try {
      await app.whenStable();
      expect(errors).toEqual([]);
      await vi.waitFor(() => {
        expect(names()).toEqual(["Amman", "Dubai"]);
      });
    } finally {
      app.destroy();
    }
  });

  it("keeps the fixed layout of fitted columns", async () => {
    // The page's features are the standard ones, and fit the columns.
    await loadServerPage("/cities");
    const layout = () =>
      document.querySelector<HTMLElement>('[data-adapttable-part="table"]')!
        .style.tableLayout;
    expect(layout()).toBe("fixed");
    const app = await bootstrapApplication(App, { providers: hydration() });
    await app.whenStable();
    expect(layout()).toBe("fixed");
    app.destroy();
  });

  it("keeps the server's rows under a palette that starts open", async () => {
    await loadServerPage("/cities", PaletteApp);
    const server = rows();
    expect(server).toHaveLength(CITIES.length);
    const app = await bootstrapApplication(PaletteApp, {
      providers: hydration(),
    });
    await vi.waitFor(() => {
      expect(
        document.querySelector('[data-adapttable-part="command-input"]')
      ).not.toBeNull();
    });
    const palette = document
      .querySelector('[data-adapttable-part="command-input"]')
      ?.closest('[data-adapttable-part="command-palette"]');
    expect(palette?.getAttribute("aria-label")).toBe("Command palette");
    expect(rows().every((row, index) => row === server[index])).toBe(true);
    app.destroy();
  });
});
