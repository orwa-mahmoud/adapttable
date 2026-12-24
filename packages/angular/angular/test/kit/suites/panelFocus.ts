import { type AdaptTableFeature, type ColumnDef } from "@adapttable/angular";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component, input } from "@angular/core";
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
    filters,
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
      { key: "name", header: "Name" },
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
          [urlSync]="false"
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
          expect(open === undefined || !open.contains(focused())).toBe(true);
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
