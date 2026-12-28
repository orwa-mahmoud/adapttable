import {
  type ColumnDef,
  injectServerData,
  type TableQueryHandler,
} from "@adapttable/angular";
import { defaultLabels } from "@adapttable/angular/adapter";
import { virtualize } from "@adapttable/angular/features";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { isPlatformServer } from "@angular/common";
import {
  type ApplicationRef,
  Component,
  type EnvironmentProviders,
  inject,
  makeStateKey,
  PendingTasks,
  PLATFORM_ID,
  type Provider,
  provideZonelessChangeDetection,
  signal,
  TransferState,
  type Type,
} from "@angular/core";
import {
  bootstrapApplication,
  provideClientHydration,
} from "@angular/platform-browser";
import { expect, vi } from "vitest";

import { jsdomWindow, withBrowserTypes } from "../browserRealm";
import type { AngularKitFeatures } from "../kit";

/** What the shared hydration suite needs from a kit. */
export interface HydratingKit {
  /** The kit's name, for the test titles. */
  readonly name: string;
  /** The kit's table. */
  readonly Table: Type<unknown>;
  /** The kit's filter row, for a header the app writes itself. */
  readonly FilterRow: Type<unknown>;
  /** The kit's standard features, as an app composes them. */
  readonly features: () => readonly unknown[];
  /** The kit's features that draw a control of its own on every row. */
  readonly rowControls: Pick<
    AngularKitFeatures,
    "rowActions" | "rowPinning" | "selection"
  >;
  /** Providers the kit's library needs at the application root. */
  readonly providers?: () => readonly (Provider | EnvironmentProviders)[];
  /** `@angular/platform-server`'s two functions, from the kit's own install. */
  readonly server: {
    readonly renderApplication: (
      bootstrap: (
        context: Parameters<typeof bootstrapApplication>[2]
      ) => Promise<ApplicationRef>,
      options: { document: string; url: string }
    ) => Promise<string>;
    readonly provideServerRendering: () => EnvironmentProviders;
  };
}

/**
 * The shared `serverSource.hydration.ssr.test.ts` suite: a table over a
 * server source hydrating over its server render, with the first page sent in
 * the HTML, with none, and on a phone; the checkbox and the actions of a row;
 * and the filter row in a table the app writes itself.
 *
 * Each kit's runner sits under its `vitest.ssr.config.ts`, in a browser window
 * with no browser testing platform, so the server platform can render first.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function serverSourceHydrationTests(
  kit: HydratingKit
): readonly ConformanceTest[] {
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
    {
      key: "name",
      header: "City",
      sortable: true,
      accessor: (row) => row.name,
    },
  ];

  interface CityPage {
    readonly key: string;
    readonly rows: readonly City[];
    readonly total: number;
  }
  const PAGE = makeStateKey<CityPage>("cities");

  /** How one run gets its first rows, and how often anyone asked for a page. */
  const run: {
    /** Wait for the first page on the server and send it with the HTML. */
    transfer: boolean;
    /** The table's own `forceMobile`; none follows the viewport. */
    forceMobile: boolean | undefined;
    requests: number;
    features: () => readonly unknown[];
  } = {
    transfer: true,
    forceMobile: false,
    requests: 0,
    features: kit.features,
  };

  @Component({
    selector: "app-root",
    imports: [kit.Table],
    template: `
      <adapt-data-table
        [source]="source"
        [columns]="columns"
        [rowKey]="rowKey"
        [forceMobile]="forceMobile"
        [features]="features"
      />
    `,
  })
  class ServerApp {
    private readonly transfer = inject(TransferState);
    private readonly pending = inject(PendingTasks);
    private readonly onServer = isPlatformServer(inject(PLATFORM_ID));
    private readonly first = run.transfer
      ? this.transfer.get(PAGE, null)
      : null;
    /** The query the server already answered; used once. */
    private answered = this.first?.key;

    readonly rows = signal<readonly City[]>(this.first?.rows ?? []);
    readonly total = signal(this.first?.total ?? 0);
    readonly responseKey = signal<string | undefined>(this.first?.key);
    readonly loading = signal(false);
    readonly forceMobile = run.forceMobile;
    readonly columns = COLUMNS;
    readonly rowKey = (row: City) => row.id;
    readonly features = run.features();

    readonly load: TableQueryHandler = (query, info) => {
      const answered = this.answered;
      this.answered = undefined;
      if (answered === info.key) return;
      run.requests += 1;
      this.loading.set(true);
      const answer = async (): Promise<void> => {
        await new Promise((resolve) => setTimeout(resolve, 5));
        if (info.signal.aborted) return;
        const start = (query.page - 1) * query.limit;
        const rows = CITIES.slice(start, start + query.limit);
        this.rows.set(rows);
        this.total.set(CITIES.length);
        this.responseKey.set(info.key);
        this.loading.set(false);
        if (this.onServer && run.transfer) {
          this.transfer.set(PAGE, {
            key: info.key,
            rows,
            total: CITIES.length,
          });
        }
      };
      // The server waits for the page only when the run sends it along.
      if (!run.transfer) return answer();
      this.pending.run(answer);
      return undefined;
    };

    readonly source = injectServerData<City>({
      rows: this.rows,
      total: this.total,
      loading: this.loading,
      responseKey: this.responseKey,
      paginationMode: "paged",
      defaults: { limit: 2 },
      onQueryChange: this.load,
    });
  }

  /** A long list the table windows, over rows it holds itself. */
  @Component({
    selector: "app-root",
    imports: [kit.Table],
    template: `
      <adapt-data-table
        [data]="rows"
        [columns]="columns"
        [rowKey]="rowKey"
        [forceMobile]="forceMobile"
        paginationMode="infinite"
        [defaults]="{ limit: 200 }"
        [features]="features"
      />
    `,
  })
  class WindowedApp {
    readonly rows: City[] = Array.from({ length: 200 }, (_, index) => ({
      id: String(index),
      name: `City ${String(index)}`,
    }));
    /** Not sortable: cards draw no sort select, whose value a server skips. */
    readonly columns: ColumnDef<City>[] = [
      { key: "name", header: "City", accessor: (row) => row.name },
    ];
    readonly rowKey = (row: City) => row.id;
    readonly forceMobile = run.forceMobile;
    readonly features = [...kit.features(), virtualize()];
  }

  /** A table of the app's own, with the kit's filter row in its head. */
  @Component({
    selector: "app-root",
    imports: [kit.FilterRow],
    template: `
      <table>
        <thead
          adaptFilterHeaderRow
          [columns]="columns"
          [defs]="defs"
          [source]="form"
          [labels]="labels"
        >
          <tr>
            <th scope="col">City</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Amman</td>
          </tr>
        </tbody>
      </table>
    `,
  })
  class OwnTableApp {
    readonly columns = [{ key: "name" }];
    readonly defs = [{ key: "name", type: "text" as const, label: "City" }];
    readonly labels = defaultLabels;
    readonly form = {
      extra: {},
      setExtra: () => undefined,
      setExtras: () => undefined,
    };
  }

  /**
   * The app's hydration providers. Angular picks the server's or the
   * browser's half when they are created, so each render creates its own.
   */
  const hydration = (): (Provider | EnvironmentProviders)[] => [
    ...(kit.providers?.() ?? []),
    provideZonelessChangeDetection(),
    provideClientHydration(),
  ];

  const parts = (name: string) => [
    ...document.querySelectorAll(`[data-adapttable-part="${name}"]`),
  ];
  const names = () => parts("row").map((row) => row.textContent.trim());

  const SHELL = "<html><head></head><body><app-root></app-root></body></html>";

  /** Load the server's page at `url`, as the browser parses it. */
  async function loadServerPage(
    url: string,
    App: Type<unknown> = ServerApp
  ): Promise<string> {
    const html = await withBrowserTypes(() =>
      kit.server.renderApplication(
        (context) =>
          bootstrapApplication(
            App,
            {
              providers: [...hydration(), kit.server.provideServerRendering()],
            },
            context
          ),
        { document: SHELL, url }
      )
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
    return html;
  }

  /** Answer the viewport's media queries as a phone would. */
  function phoneViewport(): void {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("max-width"),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      // The older pair, which Angular CDK's layout still calls.
      addListener: () => undefined,
      removeListener: () => undefined,
    }));
  }

  return collectConformanceTests(({ describe, it, beforeEach, afterEach }) => {
    describe(`a server-source table hydrating over its server render (${kit.name})`, () => {
      beforeEach(() => {
        run.transfer = true;
        run.forceMobile = false;
        run.requests = 0;
        run.features = kit.features;
        vi.spyOn(console, "error");
      });

      afterEach(() => {
        try {
          expect(console.error).not.toHaveBeenCalled();
        } finally {
          vi.restoreAllMocks();
          vi.unstubAllGlobals();
          history.replaceState(null, "", "/");
          document.body.replaceChildren();
        }
      });

      it("keeps the server's rows and asks the server only once", async () => {
        const html = await loadServerPage("/cities?page=2");
        expect(html).toContain("Irbid");
        const serverRow = parts("row")[0];
        expect(names()).toEqual(["Irbid"]);
        expect(run.requests).toBe(1);

        const app = await bootstrapApplication(ServerApp, {
          providers: hydration(),
        });
        await app.whenStable();
        expect(parts("row")[0]).toBe(serverRow);
        expect(names()).toEqual(["Irbid"]);
        expect(run.requests).toBe(1);

        // Back to the first page, as the reader's Back button would.
        const browser = jsdomWindow();
        history.replaceState(null, "", "/cities");
        browser.dispatchEvent(new browser.PopStateEvent("popstate"));
        await vi.waitFor(() => {
          expect(names()).toEqual(["Amman", "Dubai"]);
        });
        expect(run.requests).toBe(2);
        app.destroy();
      });

      it("draws the rows without an error when the server sent none", async () => {
        run.transfer = false;
        const html = await loadServerPage("/cities?page=2");
        expect(html).not.toContain("Irbid");
        const app = await bootstrapApplication(ServerApp, {
          providers: hydration(),
        });
        await vi.waitFor(() => {
          expect(names()).toEqual(["Irbid"]);
        });
        app.destroy();
      });

      it("turns the server's table into cards on a phone without an error", async () => {
        run.forceMobile = undefined;
        await loadServerPage("/cities");
        expect(names()).toEqual(["Amman", "Dubai"]);
        phoneViewport();
        const app = await bootstrapApplication(ServerApp, {
          providers: hydration(),
        });
        await app.whenStable();
        await vi.waitFor(() => {
          expect(parts("card")).toHaveLength(2);
        });
        expect(parts("row")).toHaveLength(0);
        app.destroy();
      });

      it("keeps each row's checkbox and action button, and both answer", async () => {
        const { rowActions, rowPinning, selection } = kit.rowControls;
        const selected = vi.fn();
        const opened = vi.fn();
        run.features = () => [
          selection({ onSelectionChange: selected }),
          rowActions<City>([
            { key: "open", label: "Open", onClick: (row) => opened(row.id) },
          ]),
          rowPinning(),
        ];
        await loadServerPage("/cities");
        const controls = () =>
          ["selection-cell", "actions-cell"].flatMap((part) =>
            parts(part).map((cell) =>
              cell.querySelector<HTMLElement>("input, button")
            )
          );
        const drawn = controls();
        expect(drawn).toHaveLength(4);
        expect(drawn).not.toContain(null);
        const app = await bootstrapApplication(ServerApp, {
          providers: hydration(),
        });
        await app.whenStable();
        const hydrated = controls();
        hydrated.forEach((control, index) => {
          expect(control).toBe(drawn[index]);
        });
        hydrated[0]?.click();
        hydrated[3]?.click();
        await app.whenStable();
        expect(selected).toHaveBeenCalledExactlyOnceWith(["1"]);
        expect(opened).toHaveBeenCalledExactlyOnceWith("2");
        app.destroy();
      });

      it("keeps a row's menu trigger", async () => {
        run.features = () => [
          kit.rowControls.rowActions<City>(
            [{ key: "open", label: "Open", onClick: () => undefined }],
            { layout: "menu" }
          ),
        ];
        await loadServerPage("/cities");
        const triggers = parts("row-actions-trigger");
        expect(triggers).toHaveLength(2);
        const app = await bootstrapApplication(ServerApp, {
          providers: hydration(),
        });
        await app.whenStable();
        parts("row-actions-trigger").forEach((trigger, index) => {
          expect(trigger).toBe(triggers[index]);
        });
        app.destroy();
      });

      it("hydrates the same page twice in a row without an error", async () => {
        await loadServerPage("/cities");
        const first = await bootstrapApplication(ServerApp, {
          providers: hydration(),
        });
        await first.whenStable();
        first.destroy();
        await loadServerPage("/cities");
        const second = await bootstrapApplication(ServerApp, {
          providers: hydration(),
        });
        await second.whenStable();
        expect(names()).toEqual(["Amman", "Dubai"]);
        second.destroy();
      });

      it.each([
        ["row", false],
        ["card", true],
      ] as const)(
        "sends the first %ss of a windowed list, and keeps them",
        async (part, phone) => {
          run.forceMobile = phone;
          await loadServerPage("/cities", WindowedApp);
          const sent = parts(part);
          expect(sent.length).toBeGreaterThan(5);
          expect(sent.length).toBeLessThan(60);
          expect(sent[0]?.textContent).toContain("City 0");
          const app = await bootstrapApplication(WindowedApp, {
            providers: hydration(),
          });
          await app.whenStable();
          expect(parts(part)[0]).toBe(sent[0]);
          app.destroy();
        }
      );

      it("keeps the filter row in the head of a table the app writes", async () => {
        await loadServerPage("/cities", OwnTableApp);
        const cell = document.querySelector("tbody td");
        const [row] = parts("filter-header-row");
        expect(row?.parentElement?.localName).toBe("thead");
        const app = await bootstrapApplication(OwnTableApp, {
          providers: hydration(),
        });
        await app.whenStable();
        expect(document.querySelector("tbody td")).toBe(cell);
        expect(parts("filter-header-row")).toEqual([row]);
        app.destroy();
      });
    });
  });
}
