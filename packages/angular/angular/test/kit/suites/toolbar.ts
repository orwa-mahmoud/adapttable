import {
  type AdaptTableFeature,
  type ColumnDef,
  type SortByOption,
  type TableDensity,
} from "@adapttable/angular";
import { defaultLabels } from "@adapttable/angular/adapter";
import { createMemoryAdapter } from "@adapttable/core";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component, input } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import type { AngularKitUnderTest } from "../kit";

/**
 * The shared `toolbar.test.ts` suite: behaviour every Angular kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function toolbarTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const {
    densityChooser,
    exportCsv,
    exportPdf,
    exportXlsx,
    filters,
    fullscreen,
    print,
    rowActions,
    savedViews,
    urlState,
  } = kit.features;
  return collectConformanceTests(({ describe, it, afterEach }) => {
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
          [forceMobile]="mobile()"
          [features]="features()"
          [sortByOptions]="sortByOptions()"
          [defaultDensity]="defaultDensity()"
          [density]="density()"
          [stickyHeader]="stickyHeader()"
          [stickyToolbar]="stickyToolbar()"
          [stickyTop]="stickyTop()"
          [maxHeight]="maxHeight()"
        />
      `,
    })
    class Host {
      readonly features = input<readonly AdaptTableFeature[]>([]);
      readonly mobile = input(false);
      readonly sortByOptions = input<readonly SortByOption[] | undefined>();
      readonly defaultDensity = input<TableDensity | undefined>();
      readonly density = input<TableDensity | undefined>();
      readonly stickyHeader = input(false);
      readonly stickyToolbar = input<boolean | undefined>();
      readonly stickyTop = input(0);
      readonly maxHeight = input<number | undefined>();
      readonly data = CITIES;
      readonly columns = COLUMNS;
      readonly rowKey = (row: City) => row.id;
    }

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [data]="data"
          [columns]="columns"
          [rowKey]="rowKey"
          [forceMobile]="mobile()"
          [features]="features()"
        >
          <ng-template #toolbarStart>
            <button type="button" data-host="start">Back</button>
          </ng-template>
          <ng-template #toolbar>
            <button type="button" data-host="middle">Board view</button>
          </ng-template>
          <ng-template #toolbarEnd>
            <a href="#help" data-host="end">Help</a>
          </ng-template>
        </adapt-data-table>
      `,
    })
    class SlotsHost {
      readonly features = input<readonly AdaptTableFeature[]>([]);
      readonly mobile = input(false);
      readonly data = CITIES;
      readonly columns = COLUMNS;
      readonly rowKey = (row: City) => row.id;
    }

    async function mountSlots(mobile: boolean) {
      const fixture = TestBed.createComponent(SlotsHost);
      fixture.componentRef.setInput("features", [
        filters<City>([{ key: "name", type: "text" }]),
        exportCsv(),
      ]);
      fixture.componentRef.setInput("mobile", mobile);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      const element = fixture.nativeElement as HTMLElement;
      document.body.append(element);
      const toolbar = element.querySelector(kitSelector("toolbar"));
      const at = (selector: string) => toolbar?.querySelector(selector);
      return { fixture, at };
    }

    /** Whether each node comes after the one before it, in document order. */
    function inOrder(nodes: readonly (Element | null | undefined)[]): boolean {
      return nodes.every(
        (node, index) =>
          node != null &&
          (index === 0 ||
            Boolean(
              nodes[index - 1]!.compareDocumentPosition(node) &
              Node.DOCUMENT_POSITION_FOLLOWING
            ))
      );
    }

    /** The text a select widget shows for its chosen entry. */
    function shownChoice(control: Element): string | null | undefined {
      if (control instanceof HTMLSelectElement)
        return control.selectedOptions[0]?.textContent;
      if (control instanceof HTMLInputElement) return control.value;
      return control.textContent;
    }

    async function mount(
      features: readonly AdaptTableFeature[],
      options: {
        readonly mobile?: boolean;
        readonly sortByOptions?: readonly SortByOption[];
        readonly defaultDensity?: TableDensity;
        readonly density?: TableDensity;
        readonly stickyHeader?: boolean;
        readonly stickyToolbar?: boolean;
        readonly stickyTop?: number;
        readonly maxHeight?: number;
      } = {}
    ) {
      const fixture = TestBed.createComponent(Host);
      fixture.componentRef.setInput("features", features);
      fixture.componentRef.setInput("mobile", options.mobile ?? false);
      fixture.componentRef.setInput("sortByOptions", options.sortByOptions);
      fixture.componentRef.setInput("defaultDensity", options.defaultDensity);
      fixture.componentRef.setInput("density", options.density);
      fixture.componentRef.setInput(
        "stickyHeader",
        options.stickyHeader ?? false
      );
      fixture.componentRef.setInput("stickyToolbar", options.stickyToolbar);
      fixture.componentRef.setInput("stickyTop", options.stickyTop ?? 0);
      fixture.componentRef.setInput("maxHeight", options.maxHeight);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      const element = fixture.nativeElement as HTMLElement;
      document.body.append(element);
      const part = <T extends HTMLElement>(
        name: string,
        root: ParentNode = document.body
      ) => root.querySelector<T>(kitSelector(name));
      const parts = <T extends HTMLElement>(
        name: string,
        root: ParentNode = document.body
      ) => [...root.querySelectorAll<T>(kitSelector(name))];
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

    describe(`the ${kit.name} Angular saved views menu`, () => {
      it("saves with Enter and leaves a read-only view in place", async () => {
        const held = new Map([
          [
            "views",
            JSON.stringify([
              { name: "Mine", search: "" },
              { name: "Team", search: "", readOnly: true },
            ]),
          ],
        ]);
        const { part, parts, settle } = await mount([
          savedViews({
            storageKey: "views",
            storage: {
              getItem: (key: string) => held.get(key) ?? null,
              setItem: (key: string, value: string) => {
                held.set(key, value);
              },
              removeItem: (key: string) => {
                held.delete(key);
              },
            },
          }),
        ]);
        part("views-button")!.click();
        await settle();
        await vi.waitFor(() => {
          expect(parts("views-delete")).toHaveLength(2);
        });
        expect(
          parts<HTMLButtonElement>("views-delete").map(
            (button) => button.disabled
          )
        ).toEqual([false, true]);

        const name = part<HTMLInputElement>("views-input")!;
        const enter = (isComposing: boolean) =>
          name.dispatchEvent(
            new KeyboardEvent("keydown", {
              key: "Enter",
              isComposing,
              bubbles: true,
              cancelable: true,
            })
          );
        enter(false);
        name.value = "Late";
        name.dispatchEvent(new Event("input", { bubbles: true }));
        enter(true);
        await settle();
        expect(parts("views-item")).toHaveLength(2);
        enter(false);
        await settle();
        expect(
          parts("views-item").map((item) => item.textContent.trim())
        ).toContain("Late");
        expect(name.value).toBe("");
      });

      it("rules off the name field only from views above it", async () => {
        const { part, settle } = await mount([
          savedViews({ storageKey: "views", storage: null }),
        ]);
        part("views-button")!.click();
        await settle();
        expect(part("views-input")).not.toBeNull();
        expect(part("views-divider")).toBeNull();
        const name = part<HTMLInputElement>("views-input")!;
        name.value = "Mine";
        name.dispatchEvent(new Event("input", { bubbles: true }));
        await settle();
        part("views-save")!.click();
        await settle();
        expect(part("views-item")).not.toBeNull();
        expect(part("views-divider")).not.toBeNull();
        part("views-delete")!.click();
        await settle();
        expect(part("views-divider")).toBeNull();
      });

      it("says in the reader's words that a change was not kept, until one is", async () => {
        let refuses = true;
        const answer = () =>
          refuses
            ? Promise.reject(new Error("HTTP 507 at /api/views"))
            : Promise.resolve();
        const { part, parts, settle } = await mount([
          savedViews({
            storageKey: "views",
            store: {
              list: () => Promise.resolve([{ name: "Team", search: "" }]),
              save: answer,
              remove: answer,
            },
          }),
        ]);
        part("views-button")!.click();
        await settle();
        await vi.waitFor(() => {
          expect(parts("views-item")).toHaveLength(1);
        });
        // The line carries the public part name in every kit.
        const line = () =>
          document.body.querySelector('[data-adapttable-part="views-error"]');
        const said = async () => {
          await vi.waitFor(() => {
            expect(line()?.textContent.trim()).toBe(
              defaultLabels.savedViewsError
            );
          });
          expect(line()?.getAttribute("role")).toBe("alert");
          expect(document.body.textContent).not.toContain("HTTP 507");
          expect(part("views-button")!.getAttribute("aria-expanded")).toBe(
            "true"
          );
        };
        const save = async (name: string) => {
          const field = part<HTMLInputElement>("views-input")!;
          field.value = name;
          field.dispatchEvent(new Event("input", { bubbles: true }));
          await settle();
          part("views-save")!.click();
          await settle();
        };
        expect(line()).toBeNull();

        await save("Mine");
        await said();

        refuses = false;
        await save("Kept");
        await vi.waitFor(() => {
          expect(line()).toBeNull();
        });

        refuses = true;
        parts("views-delete")[0]!.click();
        await settle();
        await said();
      });

      it("clears a typed name on Escape and closes the menu on the next one", async () => {
        const { part, settle } = await mount([
          savedViews({
            storageKey: "views",
            storage: {
              getItem: () => null,
              setItem: () => undefined,
              removeItem: () => undefined,
            },
          }),
        ]);
        part("views-button")!.click();
        await settle();
        const name = await vi.waitFor(() => {
          const field = part<HTMLInputElement>("views-input");
          expect(field).not.toBeNull();
          return field!;
        });
        name.focus();
        const expanded = () =>
          part("views-button")!.getAttribute("aria-expanded");
        const escape = async (keyCode = 27) => {
          name.dispatchEvent(
            new KeyboardEvent("keydown", {
              key: "Escape",
              keyCode,
              bubbles: true,
              cancelable: true,
            })
          );
          await settle();
        };
        name.value = "Draft";
        name.dispatchEvent(new Event("input", { bubbles: true }));
        await settle();
        // The Escape that drops a composed word, as Safari reports it.
        await escape(229);
        expect(name.value).toBe("Draft");
        expect(expanded()).toBe("true");
        await escape();
        expect(name.value).toBe("");
        expect(expanded()).toBe("true");
        await escape();
        await vi.waitFor(() => {
          expect(expanded()).toBe("false");
        });
      });
    });

    describe(`the ${kit.name} Angular sticky toolbar`, () => {
      /** jsdom has no layout: the toolbar is 47.2px tall, everything else 40px. */
      function stubToolbarHeight(): void {
        vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
          function (this: Element) {
            const height =
              this.getAttribute("data-adapttable-part") === "toolbar"
                ? 47.2
                : 40;
            return {
              x: 0,
              y: 0,
              top: 0,
              left: 0,
              right: 960,
              bottom: height,
              width: 960,
              height,
              toJSON: () => ({}),
            };
          }
        );
      }

      afterEach(() => {
        vi.restoreAllMocks();
      });

      it("pins the toolbar with a sticky header and parks the header below it", async () => {
        stubToolbarHeight();
        const { element, part } = await mount([], {
          stickyHeader: true,
          stickyTop: 12,
        });
        const toolbar = part("toolbar")!;
        expect(toolbar.style.position).toBe("sticky");
        expect(toolbar.style.top).toBe("12px");
        expect(element.querySelector("thead")?.style.top).toBe("60px");
      });

      it("watches the toolbar's size only while it is pinned", async () => {
        stubToolbarHeight();
        const watched = new Set<Element>();
        vi.stubGlobal(
          "ResizeObserver",
          class {
            private readonly targets = new Set<Element>();
            observe(target: Element): void {
              this.targets.add(target);
              watched.add(target);
            }
            unobserve(target: Element): void {
              this.targets.delete(target);
              watched.delete(target);
            }
            disconnect(): void {
              for (const target of this.targets) watched.delete(target);
              this.targets.clear();
            }
          }
        );
        const { fixture, part, settle } = await mount([]);
        const toolbar = part("toolbar")!;
        expect(watched.has(toolbar)).toBe(false);
        fixture.componentRef.setInput("stickyHeader", true);
        await settle();
        expect(toolbar.style.position).toBe("sticky");
        expect(watched.has(toolbar)).toBe(true);
        fixture.componentRef.setInput("stickyHeader", false);
        await settle();
        expect(watched.has(toolbar)).toBe(false);
      });

      it("lets the toolbar scroll away when the host says so", async () => {
        stubToolbarHeight();
        const { element, part } = await mount([], {
          stickyHeader: true,
          stickyToolbar: false,
          stickyTop: 12,
        });
        expect(part("toolbar")!.style.position).toBe("");
        expect(element.querySelector("thead")?.style.top).toBe("12px");
      });

      it("keeps the toolbar unpinned inside a maxHeight box", async () => {
        stubToolbarHeight();
        const { part } = await mount([], {
          stickyHeader: true,
          stickyToolbar: true,
          maxHeight: 300,
        });
        expect(part("toolbar")!.style.position).toBe("");
      });
    });

    describe(`the ${kit.name} Angular toolbar controls`, () => {
      it("states comfortable rows, and switches to compact", async () => {
        const { part, settle } = await mount([densityChooser()]);
        expect(part("root")?.getAttribute("data-density")).toBe("comfortable");
        const toggle = part<HTMLButtonElement>("density-toggle");
        expect(toggle?.getAttribute("aria-label")).toBe("Density: Comfortable");
        toggle!.click();
        await settle();
        expect(part("root")?.getAttribute("data-density")).toBe("compact");
        expect(toggle?.textContent?.trim()).toBe("Compact");
        expect(toggle?.getAttribute("aria-label")).toBe("Density: Compact");
        toggle!.click();
        await settle();
        expect(part("root")?.getAttribute("data-density")).toBe("comfortable");
      });

      it("offers no density control without the feature", async () => {
        const { part } = await mount([]);
        expect(part("density-toggle")).toBeNull();
        expect(part("root")?.getAttribute("data-density")).toBe("comfortable");
      });

      it("starts at the host's default density and the chooser moves from it", async () => {
        const { part, settle } = await mount([densityChooser()], {
          defaultDensity: "compact",
        });
        expect(part("root")?.getAttribute("data-density")).toBe("compact");
        part<HTMLButtonElement>("density-toggle")!.click();
        await settle();
        expect(part("root")?.getAttribute("data-density")).toBe("comfortable");
      });

      it("starts at the host's default density without the chooser", async () => {
        const { part } = await mount([], { defaultDensity: "compact" });
        expect(part("root")?.getAttribute("data-density")).toBe("compact");
      });

      it("lets a controlled density win over the default", async () => {
        const { part } = await mount([densityChooser()], {
          defaultDensity: "compact",
          density: "comfortable",
        });
        expect(part("root")?.getAttribute("data-density")).toBe("comfortable");
      });

      it("takes the table fullscreen where the browser allows it", async () => {
        Object.defineProperty(document, "fullscreenEnabled", {
          configurable: true,
          value: true,
        });
        let current: Element | null = null;
        Object.defineProperty(document, "fullscreenElement", {
          configurable: true,
          get: () => current,
        });
        const requests: Element[] = [];
        HTMLElement.prototype.requestFullscreen = function request(
          this: Element
        ) {
          requests.push(this);
          current = requests.at(-1) ?? null;
          document.dispatchEvent(new Event("fullscreenchange"));
          return Promise.resolve();
        };
        document.exitFullscreen = () => {
          current = null;
          document.dispatchEvent(new Event("fullscreenchange"));
          return Promise.resolve();
        };
        const { part, settle } = await mount([fullscreen()]);
        const toggle = part<HTMLButtonElement>("fullscreen-toggle");
        expect(toggle?.getAttribute("aria-label")).toBe("Enter fullscreen");
        toggle!.click();
        await settle();
        // The table's root, or the kit's element around it and its menus.
        expect(requests).toHaveLength(1);
        expect(requests[0]!.contains(part("root"))).toBe(true);
        expect(requests[0]).not.toBe(document.documentElement);
        expect(part("fullscreen-toggle")?.getAttribute("aria-label")).toBe(
          "Exit fullscreen"
        );
        part<HTMLButtonElement>("fullscreen-toggle")!.click();
        await settle();
        expect(part("fullscreen-toggle")?.getAttribute("aria-label")).toBe(
          "Enter fullscreen"
        );
      });

      it("exports the current view as a CSV file, and says so", async () => {
        const files: { name: string; csv: string }[] = [];
        const { part, settle } = await mount([
          exportCsv<City>({
            filename: "cities.csv",
            onAfterExport: ({ filename, csv }) => {
              files.push({ name: filename, csv });
            },
          }),
        ]);
        vi.stubGlobal("URL", {
          ...URL,
          createObjectURL: () => "blob:x",
          revokeObjectURL: () => undefined,
        });
        const button = part<HTMLButtonElement>("export-csv-button");
        expect(button?.textContent?.trim()).toBe("Export CSV");
        button!.click();
        await settle();
        await new Promise((resolve) => setTimeout(resolve, 0));
        await settle();
        expect(files[0]?.name).toBe("cities.csv");
        expect(files[0]?.csv).toContain("Dubai");
        expect(part("export-announcer")?.textContent).not.toBe("");
      });

      it("labels XLSX and PDF buttons, and prints from the toolbar", async () => {
        expect(exportXlsx(false)).toBeTruthy();
        expect(exportXlsx({ filename: "cities.xlsx" })).toBeTruthy();
        expect(exportPdf(false)).toBeTruthy();
        expect(print(() => undefined)).toBeTruthy();

        const printed: string[] = [];
        const workbook = await mount([exportXlsx()]);
        expect(workbook.part("export-csv-button")?.textContent).toContain(
          "XLSX"
        );
        workbook.fixture.destroy();

        const pdf = await mount([exportPdf()]);
        expect(pdf.part("export-csv-button")?.textContent).toContain("PDF");
        pdf.fixture.destroy();

        const { part, settle } = await mount([
          print(
            () => {
              printed.push("print");
            },
            { button: true }
          ),
        ]);
        const button = part<HTMLButtonElement>("print-button");
        expect(button?.textContent?.trim()).toBe("Print");
        button!.click();
        await settle();
        expect(printed).toEqual(["print"]);
      });

      it.each([false, true])(
        "sorts by the host's own sort options, and offers only those (cards: %s)",
        async (mobile) => {
          const { fixture, element, part } = await mount([], {
            mobile,
            sortByOptions: [{ value: "name", label: "City name" }],
          });
          // Every kit names its sort control with the table's "Sort by" label.
          const control = element.querySelector(
            `${kitSelector("toolbar")} [aria-label="Sort by"]`
          );
          if (!control) throw new Error("sort control is not rendered");
          if (control instanceof HTMLSelectElement) {
            expect(
              [...control.options].map((option) => option.textContent.trim())
            ).toEqual(["—", "City name"]);
          }
          // A kit's own select widget finds the option by its caption or value.
          if (!(await kit.chooseOption?.(fixture, control, "name"))) {
            if (!(control instanceof HTMLSelectElement))
              throw new Error("sort control is not a select");
            control.value = "name";
            control.dispatchEvent(new Event("change", { bubbles: true }));
          }
          await fixture.whenStable();
          // The chosen entry shows the host's caption, whatever the widget.
          expect(shownChoice(control)).toContain("City name");
          const order = [
            ...element.querySelectorAll(kitSelector(mobile ? "card" : "row")),
          ].map(
            (item) =>
              CITIES.find((city) => item.textContent.includes(city.name))?.name
          );
          expect(order).toEqual(["Amman", "Cairo", "Dubai"]);
          expect(part("sort-direction", element) !== null).toBe(mobile);
        }
      );

      it("shows the sort a table of cards opens with", async () => {
        const { element } = await mount(
          [urlState({ adapter: createMemoryAdapter("sort=name:desc") })],
          { mobile: true }
        );
        const control = element.querySelector(
          `${kitSelector("toolbar")} [aria-label="Sort by"]`
        )!;
        expect(shownChoice(control)).toContain("Name");
      });

      it("keeps the column sort select to the card layout", async () => {
        const desktop = await mount([]);
        expect(
          desktop.part("toolbar", desktop.element)?.textContent
        ).not.toContain("Sort by");
        desktop.fixture.destroy();
        const cards = await mount([], { mobile: true });
        expect(cards.part("toolbar", cards.element)?.textContent).toContain(
          "Sort by"
        );
        expect(cards.part("sort-direction", cards.element)).not.toBeNull();
      });

      it.each([false, true])(
        "places the host's toolbar templates around the built-in controls (cards: %s)",
        async (mobile) => {
          const { at } = await mountSlots(mobile);
          expect(
            inOrder([
              at('[data-host="start"]'),
              at(kitSelector("search-field")),
              at('[data-host="middle"]'),
              at(kitSelector("filters-button")),
              at(kitSelector("export-csv-button")),
              at('[data-host="end"]'),
            ])
          ).toBe(true);
        }
      );

      it("exports with the defaults, beside an empty actions list", async () => {
        const { part } = await mount([exportCsv(), rowActions()]);
        expect(part("export-csv-button")).not.toBeNull();
        expect(part("actions-header")).toBeNull();
      });
    });
  });
}
