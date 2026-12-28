import { type AdaptTableFeature, type ColumnDef } from "@adapttable/angular";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import {
  Component,
  input,
  type TemplateRef,
  viewChild,
  ViewContainerRef,
  ViewEncapsulation,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, vi } from "vitest";

import type { AngularKitUnderTest } from "../kit";

/**
 * The shared `panelFocus.test.ts` suite: a panel opened from a button can be
 * reached from it, and a menu walks with its keys, in every Angular kit.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function panelFocusTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const {
    columnMenu,
    commandPalette,
    editing,
    filters,
    findInTable,
    groupingPanel,
    headerFilters,
    rowReorder,
    savedViews,
  } = kit.features;
  return collectConformanceTests(({ describe, it, afterEach }) => {
    interface Row {
      id: string;
      name: string;
      team: string;
    }
    const ROWS: Row[] = [
      { id: "1", name: "Ada", team: "Core" },
      { id: "2", name: "Bea", team: "Docs" },
      { id: "3", name: "Cy", team: "Web" },
    ];
    const COLUMNS: ColumnDef<Row>[] = [
      { key: "name", header: "Name", editable: true },
      { key: "team", header: "Team", groupable: true },
    ];
    const FILTERS = [{ key: "name", type: "text", label: "Name" }] as const;

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [data]="data"
          [columns]="columns"
          [rowKey]="rowKey"
          [forceMobile]="false"
          [features]="features()"
        />
      `,
    })
    class Host {
      readonly features = input<readonly AdaptTableFeature[]>([]);
      readonly data = ROWS;
      readonly columns = COLUMNS;
      readonly rowKey = (row: Row) => row.id;
    }

    /** A page a route reuse strategy keeps: off the document, still alive. */
    @Component({
      imports: [AdaptDataTable],
      template: `
        <ng-container #outlet />
        <ng-template #page>
          <adapt-data-table
            [data]="data"
            [columns]="columns"
            [rowKey]="rowKey"
            [forceMobile]="false"
            [features]="features()"
          />
        </ng-template>
      `,
    })
    class KeptPage extends Host {
      readonly outlet = viewChild.required("outlet", {
        read: ViewContainerRef,
      });
      readonly page = viewChild.required<TemplateRef<unknown>>("page");
    }

    /** A table inside a web component, whose events the page sees as its own. */
    @Component({
      imports: [AdaptDataTable],
      encapsulation: ViewEncapsulation.ShadowDom,
      template: `
        <adapt-data-table
          [data]="data"
          [columns]="columns"
          [rowKey]="rowKey"
          [forceMobile]="false"
          [features]="features"
        />
      `,
    })
    class ShadowHost {
      readonly features = [
        filters([...FILTERS]),
        savedViews({ storageKey: "views" }),
        groupingPanel("team"),
        rowReorder<Row>(() => undefined, {
          movePolicy: "auto",
          onGroupMove: () => undefined,
        }),
      ];
      readonly data = ROWS;
      readonly columns = COLUMNS;
      readonly rowKey = (row: Row) => row.id;
    }

    const all = (name: string, root: ParentNode = document) => [
      ...root.querySelectorAll<HTMLElement>(kitSelector(name)),
    ];
    const focused = () => document.activeElement as HTMLElement;

    async function mount(features: readonly AdaptTableFeature[]) {
      const fixture = TestBed.createComponent(Host);
      fixture.componentRef.setInput("features", features);
      document.body.append(fixture.nativeElement as HTMLElement);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      return async (control: HTMLElement) => {
        control.focus();
        control.click();
        await fixture.whenStable();
      };
    }

    /** Focus is in the panel, or Tab goes from the button into it. */
    async function reached(trigger: HTMLElement, panel: string) {
      await vi.waitFor(() => {
        const [open] = all(panel);
        expect(open).toBeDefined();
        const inline = trigger.parentElement?.contains(open!) === true;
        expect(inline || open!.contains(focused())).toBe(true);
      });
    }

    const walk = (key: string) =>
      focused().dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })
      );

    afterEach(() => {
      document.body.replaceChildren();
    });

    describe(`focus in an opened panel (${kit.name} Angular)`, () => {
      it("reaches the toolbar's panels from their buttons", async () => {
        const press = await mount([
          columnMenu(),
          savedViews({ storageKey: "views" }),
          filters([...FILTERS]),
        ]);
        for (const [button, panel] of [
          ["column-menu-button", "column-menu-panel"],
          ["views-button", "views-panel"],
          ["filters-button", "filters-popover"],
        ] as const) {
          const trigger = all(button)[0]!;
          await press(trigger);
          await reached(trigger, panel);
          // What opens is what the button promises, under the same name.
          expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
          const dialog = all(panel)[0]!.closest('[role="dialog"]');
          expect(dialog?.getAttribute("aria-label")).toBe(
            trigger.textContent.trim()
          );
          await press(trigger);
        }
      });

      it("shows one toolbar panel at a time to a keyboard, and one Escape closes it", async () => {
        const press = await mount([
          columnMenu(),
          savedViews({ storageKey: "views" }),
          filters([...FILTERS]),
        ]);
        const [columns, views, filter] = [
          "column-menu-button",
          "views-button",
          "filters-button",
        ].map((name) => all(name)[0]!);
        const opened = () =>
          [columns, views, filter].filter(
            (button) => button?.getAttribute("aria-expanded") === "true"
          );
        // Enter on a button clicks it with no press before.
        for (const button of [columns, views, filter, columns, filter, views]) {
          await press(button!);
          await vi.waitFor(() => {
            expect(opened()).toEqual([button]);
          });
        }
        walk("Escape");
        await vi.waitFor(() => {
          expect(opened()).toEqual([]);
          expect(focused()).toBe(views);
        });
      });

      /** Open what a shortcut opens, and leave it again by Escape. */
      async function visit(key: string, field: string) {
        focused().dispatchEvent(
          new KeyboardEvent("keydown", {
            key,
            ctrlKey: true,
            bubbles: true,
            cancelable: true,
          })
        );
        await vi.waitFor(() => {
          expect(all(field)).toHaveLength(1);
        });
        all(field)[0]!.focus();
        walk("Escape");
        await vi.waitFor(() => {
          expect(all(field)).toHaveLength(0);
        });
      }

      it("goes back to the cell whose editor find was opened from", async () => {
        await mount([editing<Row>(() => undefined), findInTable()]);
        const row = document.querySelector('[data-row-id="2"]')!;
        all("edit-cell-activate", row)[0]!.dispatchEvent(
          new MouseEvent("dblclick", { bubbles: true })
        );
        await vi.waitFor(() => {
          expect(all("edit-cell-editor", row)).toHaveLength(1);
        });
        all("edit-cell-editor", row)[0]!.focus();
        await visit("f", "find-input");
        await vi.waitFor(() => {
          expect(row.contains(focused())).toBe(true);
        });
      });

      it("keeps the filters open while a value is typed, composed or given a palette", async () => {
        const press = await mount([filters([...FILTERS]), commandPalette()]);
        expect(all("command-palette-button")).toHaveLength(0);
        const button = all("filters-button")[0]!;
        await press(button);
        await vi.waitFor(() => {
          expect(all("filter-input")).toHaveLength(1);
        });
        const field = all("filter-input")[0]!;
        field.focus();
        walk("a");
        // An input method's Escape gives up a word, not the panel.
        focused().dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "Escape",
            isComposing: true,
            bubbles: true,
            cancelable: true,
          })
        );
        await new Promise((resolve) => setTimeout(resolve));
        expect(all("filter-input")).toEqual([field]);
        await visit("k", "command-input");
        await vi.waitFor(() => {
          expect(focused()).not.toBe(document.body);
        });
      });

      it("goes back to the panel the command palette was opened over, or to its button", async () => {
        const press = await mount([
          columnMenu(),
          commandPalette({ button: true }),
        ]);
        const button = all("column-menu-button")[0]!;
        await press(button);
        await reached(button, "column-menu-panel");
        all("column-menu-search")[0]!.focus();
        await visit("k", "command-input");
        await vi.waitFor(() => {
          const [panel] = all("column-menu-panel");
          expect(focused() === button || panel?.contains(focused())).toBe(true);
        });
      });

      // jsdom fails on the `:focus` Taiga UI asks its fields for there.
      if (kit.name !== "taiga-ui")
        it("keeps a panel open for a press inside it, in a shadow root", async () => {
          const fixture = TestBed.createComponent(ShadowHost);
          const host = fixture.nativeElement as HTMLElement;
          document.body.append(host);
          fixture.autoDetectChanges();
          await fixture.whenStable();
          const inTable = host.shadowRoot!;
          // A kit draws its panels in the table, or in its library's own layer.
          const find = (name: string) =>
            all(name, inTable)[0] ?? all(name, document)[0];
          const press = async (element: HTMLElement) => {
            for (const type of ["mousedown", "mouseup", "click"])
              element.dispatchEvent(
                new MouseEvent(type, {
                  bubbles: true,
                  cancelable: true,
                  composed: true,
                  detail: 1,
                })
              );
            await fixture.whenStable();
          };
          for (const [button, field] of [
            ["filters-button", "filter-input"],
            ["views-button", "views-input"],
          ] as const) {
            await press(find(button)!);
            await vi.waitFor(() => {
              expect(find(field)).toBeDefined();
            });
            await press(find(field)!);
            expect(find(field)).toBeDefined();
          }
        });

      it.each([
        ["column-menu-button", "column-menu-search", "popover"],
        ["views-button", "views-input", "popover"],
        ["filters-button", "filters-form", "popover"],
        ["filters-button", "filters-form", "drawer"],
        ["command-palette-button", "command-input", "popover"],
        ["row-move-menu-trigger", "row-move-menu-item", "popover"],
      ] as const)(
        "takes the panel of %s along when its page is kept for later (%s, %s)",
        async (button, content, mode) => {
          const fixture = TestBed.createComponent(KeptPage);
          fixture.componentRef.setInput("features", [
            columnMenu(),
            savedViews({ storageKey: "views" }),
            filters([...FILTERS], { mode }),
            commandPalette({ button: true }),
            groupingPanel("team"),
            rowReorder<Row>(() => undefined, {
              movePolicy: "auto",
              onGroupMove: () => undefined,
            }),
          ]);
          document.body.append(fixture.nativeElement as HTMLElement);
          fixture.autoDetectChanges();
          const { outlet, page } = fixture.componentInstance;
          outlet().createEmbeddedView(page());
          await fixture.whenStable();
          const open = async () => {
            const trigger = all(button)[0]!;
            trigger.focus();
            trigger.click();
            await vi.waitFor(() => {
              expect(all(content).length).toBeGreaterThan(0);
            });
          };
          await open();
          const kept = outlet().detach()!;
          await vi.waitFor(() => {
            expect(all(content)).toHaveLength(0);
          });
          outlet().insert(kept);
          await fixture.whenStable();
          // Drawn in the table, it is still open; from a layer, it reopens.
          if (all(content).length === 0) await open();
          expect(all(content).length).toBeGreaterThan(0);
        }
      );

      it("walks a menu with its keys, in a shadow root", async () => {
        const fixture = TestBed.createComponent(ShadowHost);
        const host = fixture.nativeElement as HTMLElement;
        document.body.append(host);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        const inTable = host.shadowRoot!;
        const items = () => [
          ...all("row-move-menu-item", inTable),
          ...all("row-move-menu-item"),
        ];
        const inside = () =>
          (inTable.activeElement ?? document.activeElement) as HTMLElement;
        const trigger = all("row-move-menu-trigger", inTable)[0]!;
        trigger.focus();
        trigger.click();
        await fixture.whenStable();
        await vi.waitFor(() => {
          expect(items().length).toBeGreaterThan(1);
        });
        const menu = items()[0]!.closest('[role="menu"]');
        // Some kits offer the places as plain buttons, which Tab walks.
        if (!menu) return;
        items()[0]!.focus();
        for (const place of [1, 0]) {
          inside().dispatchEvent(
            new KeyboardEvent("keydown", {
              key: place === 1 ? "ArrowDown" : "ArrowUp",
              bubbles: true,
              composed: true,
              cancelable: true,
            })
          );
          expect(inside()).toBe(items()[place]);
        }
      });

      it("reaches a header filter from its funnel", async () => {
        const press = await mount([filters([...FILTERS]), headerFilters()]);
        const trigger = all(
          "filter-header-trigger"
        )[0]!.querySelector<HTMLElement>("button,summary")!;
        await press(trigger);
        await reached(trigger, "filter-header-cell");
        if (trigger.hasAttribute("aria-haspopup")) {
          expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
        }
        all("filter-header-cell")[0]!
          .querySelector<HTMLElement>("input")!
          .focus();
        walk("Escape");
        await vi.waitFor(() => {
          const [open] = all("filter-header-cell");
          expect(open?.contains(focused()) ?? false).toBe(false);
          expect(focused()).toBe(trigger);
        });
      });

      it("walks the row move menu with its keys, then asks before it moves", async () => {
        const onGroupMove = vi.fn();
        const press = await mount([
          groupingPanel("team"),
          rowReorder<Row>(() => undefined, {
            movePolicy: "confirm",
            onGroupMove,
          }),
        ]);
        await press(all("row-move-menu-trigger")[0]!);
        const items = () => all("row-move-menu-item");
        await vi.waitFor(() => {
          expect(items().length).toBeGreaterThan(1);
          // This library leaves the focus on the button until ArrowDown.
          if (kit.name === "ng-bootstrap" && focused() !== items()[0]) {
            walk("ArrowDown");
          }
          expect(focused()).toBe(items()[0]);
        });
        if (all("row-move-menu-content")[0]!.closest('[role="menu"]')) {
          walk("ArrowDown");
          expect(focused()).toBe(items()[1]);
          walk("Home");
          expect(focused()).toBe(items()[0]);
        }
        await press(items()[0]!);
        await vi.waitFor(() => {
          const asked = all("row-move-confirmation")[0]!;
          expect(asked.closest('[role="menu"]')).toBeNull();
          expect(focused().textContent).toContain("Cancel");
          expect(asked.contains(focused())).toBe(true);
        });
        expect(onGroupMove).not.toHaveBeenCalled();
        // A press elsewhere answers the question no.
        const elsewhere = document.createElement("button");
        document.body.append(elsewhere);
        const fire = (type: string) =>
          elsewhere.dispatchEvent(
            new MouseEvent(type, { bubbles: true, cancelable: true })
          );
        fire("pointerdown");
        fire("mousedown");
        elsewhere.focus();
        fire("pointerup");
        fire("mouseup");
        fire("click");
        await vi.waitFor(() => {
          expect(all("row-move-confirmation")).toHaveLength(0);
        });
        expect(onGroupMove).not.toHaveBeenCalled();
      });

      it.each(["Escape", "a destination"])(
        "closes the row move menu on %s, back on its button",
        async (end) => {
          const onGroupMove = vi.fn();
          const press = await mount([
            groupingPanel("team"),
            rowReorder<Row>(() => undefined, {
              movePolicy: "auto",
              onGroupMove,
            }),
          ]);
          const trigger = all("row-move-menu-trigger")[0]!;
          const isOpen = () => {
            const details = trigger.closest("details");
            return details
              ? details.open
              : trigger.getAttribute("aria-expanded") === "true";
          };
          await press(trigger);
          await vi.waitFor(() => {
            expect(isOpen()).toBe(true);
            expect(all("row-move-menu-item").length).toBeGreaterThan(0);
          });
          const item = all("row-move-menu-item")[0]!;
          if (end === "Escape") {
            item.focus();
            walk("Escape");
          } else {
            await press(item);
            await vi.waitFor(() => {
              expect(onGroupMove).toHaveBeenCalledOnce();
            });
          }
          await vi.waitFor(() => {
            expect(isOpen()).toBe(false);
            expect(document.activeElement).toBe(trigger);
          });
        }
      );
    });
  });
}
