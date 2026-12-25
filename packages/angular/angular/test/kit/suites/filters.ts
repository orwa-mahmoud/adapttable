import {
  ADAPTTABLE_URL_ADAPTER,
  type ColumnDef,
  type ExtraFilters,
  type FilterDef,
  type FilterTypeSpec,
  type TableLabels,
} from "@adapttable/angular";
import {
  defaultFilterRegistry,
  type FiltersMode,
  type FilterWidgetRenderProps,
} from "@adapttable/angular/adapter";
import { createMemoryAdapter } from "@adapttable/core";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import {
  Component,
  computed,
  input,
  type TemplateRef,
  viewChild,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { declareFeatureOptions } from "../declareFeatureOptions";
import { type AngularKitUnderTest } from "../kit";

/**
 * The shared `filters.test.ts` suite: behaviour every Angular kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function filtersTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const { filterTypes, filters, headerFilters, urlState } = kit.features;
  return collectConformanceTests(({ describe, it, afterEach }) => {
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
          [forceMobile]="cards()"
          [features]="shown()"
          [labels]="labels()"
          [defaults]="defaults()"
          [onClearFilters]="onClearFilters()"
        />
      `,
    })
    class Host {
      readonly features = input([filters(DEFS)]);
      readonly mode = input<FiltersMode>("popover");
      readonly cards = input(false);
      readonly fields = input<boolean | undefined>(true);
      readonly shown = computed(() =>
        declareFeatureOptions(this.features(), {
          filters: { filtersMode: this.mode(), filterFields: this.fields() },
        })
      );
      readonly labels = input<Partial<TableLabels> | undefined>(undefined);
      readonly defaults = input<{ extra?: ExtraFilters } | undefined>(
        undefined
      );
      readonly onClearFilters = input<(() => void) | undefined>();
      readonly custom =
        viewChild.required<TemplateRef<FilterWidgetRenderProps<Person>>>(
          "custom"
        );
      readonly data = PEOPLE;
      readonly columns = COLUMNS;
      readonly rowKey = (row: Person) => row.id;
    }

    async function mount(
      features = [filters(DEFS)],
      mode: FiltersMode = "popover",
      fields = true,
      defaults?: { extra?: ExtraFilters },
      onClearFilters?: () => void
    ) {
      const fixture = TestBed.createComponent(Host);
      fixture.componentRef.setInput("features", features);
      fixture.componentRef.setInput("mode", mode);
      fixture.componentRef.setInput("fields", fields);
      fixture.componentRef.setInput("defaults", defaults);
      fixture.componentRef.setInput("onClearFilters", onClearFilters);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      const element = fixture.nativeElement as HTMLElement;
      document.body.append(element);
      // The table first, then the document, where an overlay renders.
      const part = <T extends HTMLElement>(
        name: string,
        root: ParentNode = element
      ) =>
        root.querySelector<T>(kitSelector(name)) ??
        (root === element
          ? document.querySelector<T>(kitSelector(name))
          : null);
      const parts = <T extends HTMLElement>(
        name: string,
        root: ParentNode = element
      ) => {
        const local = [...root.querySelectorAll<T>(kitSelector(name))];
        return local.length > 0 || root !== element
          ? local
          : [...document.querySelectorAll<T>(kitSelector(name))];
      };
      const ids = () => parts("row").map((row) => row.dataset.rowId);
      const settle = () => fixture.whenStable();
      const field = (caption: string) =>
        parts("filter-field").find(
          (candidate) =>
            part("filter-label", candidate)?.textContent?.trim() === caption
        );
      const type = async (
        control: Element | null | undefined,
        value: string
      ) => {
        if (!control) throw new Error("target is not rendered");
        if (await kit.chooseOption?.(fixture, control, value)) return;
        const target =
          control instanceof HTMLInputElement ||
          control instanceof HTMLSelectElement
            ? control
            : control.querySelector<HTMLInputElement | HTMLSelectElement>(
                "input, select"
              );
        if (!target) throw new Error("input is not rendered");
        target.value = value;
        target.dispatchEvent(
          new Event(target instanceof HTMLSelectElement ? "change" : "input", {
            bubbles: true,
          })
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

    describe(`the ${kit.name} Angular filters`, () => {
      it("changes a text filter's operator", async () => {
        const { part, ids, field, type, openFilters } = await mount();
        await openFilters();
        await type(part("filter-input", field("Name")), "a");
        await type(part("filter-operator", field("Name")), "startsWith");
        expect(ids()).toEqual(["1"]);
      });

      it.each(["select", "multiSelect"] as const)(
        "says at a %s field that its choices did not load",
        async (type) => {
          const warn = vi
            .spyOn(console, "warn")
            .mockImplementation(() => undefined);
          const failing: FilterDef<Person> = {
            key: "city",
            type,
            options: () => Promise.reject(new Error("offline")),
          };
          const { fixture, field, openFilters, settle } = await mount([
            filters([failing]),
          ]);
          fixture.componentRef.setInput("labels", {
            errorMessage: "The choices did not load.",
          });
          await openFilters();
          await settle();
          const line = () =>
            field("City")?.querySelector(
              '[data-adapttable-part="filter-options-error"]'
            )?.textContent;
          await vi.waitFor(() => {
            expect(line()).toBe("The choices did not load.");
          });
          warn.mockRestore();
        }
      );

      it("names the popover's Clear and Done buttons", async () => {
        const { part, openFilters, settle } = await mount();
        await openFilters();
        const named = (name: string) =>
          document.querySelector<HTMLButtonElement>(
            `[data-adapttable-part="${name}"]`
          );
        expect(named("filters-clear")?.textContent).toContain("Clear all");
        expect(named("filters-done")?.textContent).toContain("Done");
        named("filters-done")!.click();
        await settle();
        expect(part("filter-field")).toBeNull();
      });

      it.each(["popover", "drawer"] as const)(
        "keeps the focus in the %s's field while a filter is typed",
        async (mode) => {
          const { part, ids, field, type, openFilters, settle } = await mount(
            [filters(DEFS)],
            mode
          );
          await openFilters();
          const name = part<HTMLInputElement>("filter-input", field("Name"))!;
          await vi.waitFor(() => {
            name.focus();
            expect(document.activeElement).toBe(name);
          });
          await type(name, "a");
          await type(name, "ad");
          await settle();
          expect(ids()).toEqual(["1"]);
          expect(name.isConnected).toBe(true);
          expect(document.activeElement).toBe(name);
        }
      );

      it.each(["popover", "drawer"] as const)(
        "keeps its %s open while Escape drops a word an input method is composing",
        async (mode) => {
          const { part, field, openFilters, settle } = await mount(
            [filters(DEFS)],
            mode
          );
          await openFilters();
          const name = part<HTMLInputElement>("filter-input", field("Name"))!;
          name.focus();
          const escape = async (isComposing: boolean) => {
            name.dispatchEvent(
              new KeyboardEvent("keydown", {
                key: "Escape",
                // Some dialogs read the code alone.
                keyCode: 27,
                isComposing,
                bubbles: true,
                cancelable: true,
              })
            );
            await settle();
          };
          await escape(true);
          expect(part("filter-field")).not.toBeNull();
          await escape(false);
          await vi.waitFor(() => {
            expect(part("filter-field")).toBeNull();
          });
        }
      );

      it("holds the per-field form beside the AND/OR tree by default", async () => {
        const { part, field, openFilters } = await mount();
        await openFilters();
        expect(field("Name")).toBeDefined();
        expect(part("filter-tree")).not.toBeNull();
      });

      it("keeps only the AND/OR tree when the per-field form is off", async () => {
        const { part, parts, openFilters } = await mount(
          [filters(DEFS)],
          "popover",
          false
        );
        await openFilters();
        expect(parts("filter-field")).toHaveLength(0);
        expect(part("filter-tree")).not.toBeNull();
      });

      it("words an active filter's chip with the host's filter label", async () => {
        const { parts } = await mount(
          [filters(DEFS, { filterLabels: { city: (v) => `Based in ${v}` } })],
          "popover",
          true,
          { extra: { city: "Dubai" } }
        );
        const chips = parts("chip").map((chip) => chip.textContent.trim());
        expect(chips.some((text) => text.includes("Based in Dubai"))).toBe(
          true
        );
      });

      it("draws the app's own chip beside the filters', and tells the app when it goes", async () => {
        const onRemove = vi.fn();
        const { parts, ids, settle } = await mount(
          [
            filters(DEFS, {
              extraChips: [{ key: "mine", label: "Only mine", onRemove }],
            }),
          ],
          "popover",
          true,
          { extra: { city: "Dubai" } }
        );
        const own = () =>
          parts("chip").find((chip) => chip.textContent.includes("Only mine"));
        expect(
          parts("chip").some((chip) => chip.textContent.includes("Dubai"))
        ).toBe(true);
        document
          .querySelector<HTMLElement>(
            '[aria-label="Remove filter: Only mine"]'
          )!
          .click();
        await settle();
        expect(onRemove).toHaveBeenCalledOnce();
        // The chip is the app's: the filters stay, and so does it.
        expect(ids()).toEqual(["1", "3"]);
        expect(own()).toBeDefined();
      });

      it("tells the host after Clear all empties the filters", async () => {
        const onClearFilters = vi.fn();
        const { parts, settle } = await mount(
          [filters(DEFS)],
          "popover",
          true,
          { extra: { city: "Dubai" } },
          onClearFilters
        );
        const clearAll = parts<HTMLButtonElement>("chip-remove").find(
          (button) => /clear/i.test(button.textContent)
        );
        clearAll!.click();
        await settle();
        expect(onClearFilters).toHaveBeenCalledTimes(1);
        expect(
          parts("chip").some((chip) => chip.textContent.includes("Dubai"))
        ).toBe(false);
      });

      it("offers header funnels without the Filters button", async () => {
        const { element, part, parts } = await mount([
          filters(),
          headerFilters(),
        ]);
        expect(part("filters-button")).not.toBeNull();
        // The shared part name, beside any part name the kit keeps for itself.
        expect(
          element.querySelector('[data-adapttable-part="filters-button"]')
        ).toBe(part("filters-button"));
        const headerOnly = await mount([headerFilters()]);
        expect(headerOnly.part("filters-button")).toBeNull();
        expect(parts("filter-header-trigger")).toHaveLength(0);
      });

      it("draws each field with the widget composed for its kind", async () => {
        const composed = kit.features.filtersWith([
          kit.features.textFilterWidget,
          kit.features.rangeFilterWidget,
        ]);
        const { parts, openFilters } = await mount([
          composed<Person>([
            { key: "name", type: "text" },
            { key: "age", type: "numberRange" },
          ]),
        ]);
        await openFilters();
        expect(parts("filter-field")).toHaveLength(2);
        expect(parts("filter-operator")).toHaveLength(2);
      });

      it("leaves an external filter out of the popover and the tree", async () => {
        const external: FilterDef<Person>[] = [
          { key: "name", type: "text", label: "Name", external: true },
          {
            key: "city",
            type: "select",
            label: "City",
            options: [
              { value: "Dubai", label: "Dubai" },
              { value: "Amman", label: "Amman" },
            ],
          },
        ];
        const { field, part, openFilters } = await mount([filters(external)]);
        await openFilters();
        expect(field("Name")).toBeUndefined();
        expect(field("City")).toBeDefined();
        expect(part("filter-tree")?.textContent).not.toContain("Name");
      });

      it("leaves the fields to the headers unless they are asked for", async () => {
        const headed = await mount([filters(DEFS), headerFilters()]);
        headed.fixture.componentRef.setInput("fields", undefined);
        await headed.settle();
        await headed.openFilters();
        expect(headed.part("filter-tree")).not.toBeNull();
        expect(headed.field("City")).toBeUndefined();
        headed.fixture.destroy();
        const both = await mount([filters(DEFS), headerFilters()]);
        await both.openFilters();
        expect(both.field("City")).toBeDefined();
      });

      it("draws the fields in the panel while the rows are cards", async () => {
        const { fixture, part, field, openFilters, settle } = await mount([
          filters(DEFS),
          headerFilters(),
        ]);
        fixture.componentRef.setInput("fields", undefined);
        fixture.componentRef.setInput("cards", true);
        await settle();
        await openFilters();
        expect(part("filter-tree")).not.toBeNull();
        expect(field("City")).toBeDefined();
        fixture.componentRef.setInput("cards", false);
        await settle();
        expect(field("City")).toBeUndefined();
        fixture.componentRef.setInput("cards", true);
        await settle();
        expect(field("City")).toBeDefined();
      });

      it("leaves an external filter off the header funnel", async () => {
        const external: FilterDef<Person>[] = [
          { key: "name", type: "text", label: "Name", external: true },
          { key: "city", type: "text", label: "City" },
        ];
        const { element } = await mount([filters(external), headerFilters()]);
        expect(
          element.querySelector(
            '[data-column-key="name"] [data-adapttable-part="filter-header-trigger"]'
          )
        ).toBeNull();
        expect(
          element.querySelector(
            '[data-column-key="city"] [data-adapttable-part="filter-header-trigger"]'
          )
        ).not.toBeNull();
      });

      it("announces a header funnel as a filter for its column", async () => {
        const { element, fixture, settle } = await mount([
          filters(DEFS),
          headerFilters(),
        ]);
        const name = () => {
          const funnel = element.querySelector(
            `[data-column-key="name"] ${kitSelector("filter-header-trigger")}`
          );
          return (
            funnel?.matches("[aria-label]")
              ? funnel
              : funnel?.querySelector("[aria-label]")
          )?.getAttribute("aria-label");
        };
        expect(name()).toBe("Filters: Name");
        fixture.componentRef.setInput("labels", { filters: "Filtres" });
        await settle();
        expect(name()).toBe("Filtres: Name");
      });

      it("draws no Filters button when every filter is external", async () => {
        const { part } = await mount([
          filters(DEFS.map((def) => ({ ...def, external: true }))),
        ]);
        expect(part("filters-button")).toBeNull();
      });

      it("shows a chip for an external filter read from the URL and clears it", async () => {
        const adapter = createMemoryAdapter("f_city=Dubai");
        @Component({
          imports: [AdaptDataTable],
          providers: [{ provide: ADAPTTABLE_URL_ADAPTER, useValue: adapter }],
          template: `
            <adapt-data-table
              [data]="data"
              [columns]="columns"
              [rowKey]="rowKey"
              [features]="features"
            />
          `,
        })
        class UrlHost {
          readonly features = [
            urlState(),
            filters<Person>([
              {
                key: "city",
                type: "select",
                label: "City",
                external: true,
                options: [
                  { value: "Dubai", label: "Dubai" },
                  { value: "Amman", label: "Amman" },
                ],
              },
            ]),
          ];
          readonly data = PEOPLE;
          readonly columns = COLUMNS;
          readonly rowKey = (row: Person) => row.id;
        }
        const fixture = TestBed.createComponent(UrlHost);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        const element = fixture.nativeElement as HTMLElement;
        document.body.append(element);
        const chip = element.querySelector("[data-adapttable-part='chips']");
        expect(chip?.textContent).toMatch(/Dubai/);
        expect(adapter.getSearch()).toContain("f_city=Dubai");
        expect(element.textContent).toContain("Ada");
        expect(element.textContent).not.toContain("Grace");
        element
          .querySelector<HTMLButtonElement>(
            "[data-adapttable-part='chip-remove']"
          )
          ?.click();
        await fixture.whenStable();
        expect(element.textContent).toContain("Grace");
        expect(adapter.getSearch()).not.toContain("f_city=Dubai");
      });

      it("says nothing matched when a filter leaves no rows", async () => {
        const { part, field, type, openFilters } = await mount();
        await openFilters();
        await type(part("filter-input", field("Name")), "nobody");
        expect(part("empty")?.textContent).toContain("No results");
      });
    });

    function customSpec(render: FilterTypeSpec["render"]): FilterTypeSpec {
      return { ...defaultFilterRegistry.get("text")!, type: "custom", render };
    }

    const CUSTOM_DEFS: readonly FilterDef<Person>[] = [
      { key: "name", type: "custom", label: "Person" },
    ];

    @Component({
      selector: "adapt-test-custom-filter",
      template: `<span data-custom-component>{{ def().label }}</span>`,
    })
    class CustomFilter {
      readonly def = input.required<FilterDef<Person>>();
    }

    describe("registered Angular renderers in the filters panel", () => {
      it("draws a registered template in place of the kit widget", async () => {
        // The render runs when the panel draws, after the host has its template.
        const host: {
          template?: TemplateRef<FilterWidgetRenderProps<Person>>;
        } = {};
        const { fixture, part, openFilters } = await mount([
          filters(CUSTOM_DEFS),
          filterTypes([customSpec(() => host.template ?? null)]),
        ]);
        host.template = fixture.componentInstance.custom();
        await openFilters();
        const input = part("filters-form")?.querySelector<HTMLInputElement>(
          "input[data-custom-filter]"
        );
        expect(input?.getAttribute("aria-label")).toBe("Person");
        expect(part("filter-input")).toBeNull();
      });

      it("draws a registered component in place of the kit widget", async () => {
        const { part, openFilters } = await mount([
          filters(CUSTOM_DEFS),
          filterTypes([customSpec(() => CustomFilter)]),
        ]);
        await openFilters();
        expect(
          part("filters-form")?.querySelector("[data-custom-component]")
            ?.textContent
        ).toBe("Person");
        expect(part("filter-input")).toBeNull();
      });
    });

    describe("registered Angular form renderers", () => {
      it.each([
        { value: "Custom caption", text: "Custom caption" },
        { value: 7, text: "7" },
        { value: undefined, text: null },
        { value: 0, text: null },
        { value: {}, text: null },
      ])(
        "renders text or uses the kit widget for $value",
        async ({ value, text }) => {
          const { part, openFilters } = await mount([
            filters(CUSTOM_DEFS),
            filterTypes([
              customSpec(value === undefined ? undefined : () => value),
            ]),
          ]);
          await openFilters();
          if (text) {
            expect(part("filters-form")?.textContent).toContain(text);
            expect(part("filter-input")).toBeNull();
          } else {
            expect(part("filter-input")).not.toBeNull();
            expect(part("filters-form")?.textContent).not.toContain(
              "[object Object]"
            );
          }
        }
      );
    });
  });
}
