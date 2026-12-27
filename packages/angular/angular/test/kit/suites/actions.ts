import {
  type AdaptTableFeature,
  type ColumnDef,
  type ConfirmHandler,
  type RowAction,
} from "@adapttable/angular";
import { feature } from "@adapttable/angular/features";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component, input } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import type { AngularKitUnderTest } from "../kit";

/** The kits whose library has a tooltip `rowActions()` brings. */
const TOOLTIP_KITS: ReadonlySet<string> = new Set([
  "angular-material",
  "ng-bootstrap",
  "ngx-bootstrap",
  "spartan",
  "taiga-ui",
]);

/** The kits whose library keeps the pointer from a disabled button. */
const NO_POINTER_KITS: ReadonlySet<string> = new Set([
  "angular-material",
  "ng-bootstrap",
  "ngx-bootstrap",
]);

/**
 * The shared `actions.test.ts` suite: behaviour every Angular kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function actionsTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const { bulkActions, rowActions, rowPinning, statusBar } = kit.features;
  return collectConformanceTests(({ describe, it, beforeEach, afterEach }) => {
    interface Person {
      id: string;
      name: string;
    }

    const PEOPLE: Person[] = Array.from({ length: 12 }, (_, index) => ({
      id: String(index + 1),
      name: `Person ${String(index + 1)}`,
    }));

    const COLUMNS: ColumnDef<Person>[] = [
      { key: "name", accessor: (row) => row.name },
    ];

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [data]="data"
          [columns]="columns"
          [rowKey]="rowKey"
          [forceMobile]="mobile()"
          [defaults]="{ limit: 5 }"
          [features]="features()"
          [confirm]="confirm"
          [classNames]="{ rowActionsList: 'host-list' }"
        />
      `,
    })
    class Host {
      readonly features = input<readonly AdaptTableFeature[]>([]);
      readonly mobile = input(false);
      readonly data = PEOPLE;
      readonly columns = COLUMNS;
      readonly rowKey = (row: Person) => row.id;
      readonly answer = input<"yes" | "no">("yes");
      readonly asked: string[] = [];
      readonly confirm: ConfirmHandler = (request) => {
        this.asked.push(request.title);
        if (this.answer() === "yes") request.onConfirm();
      };
    }

    async function mount(
      features: readonly AdaptTableFeature[],
      mobile = false
    ) {
      const fixture = TestBed.createComponent(Host);
      fixture.componentRef.setInput("features", features);
      fixture.componentRef.setInput("mobile", mobile);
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
      return {
        fixture,
        element,
        part,
        parts,
        settle: () => fixture.whenStable(),
      };
    }

    afterEach(() => {
      document.body.innerHTML = "";
    });

    describe(`the ${kit.name} Angular bulk actions`, () => {
      it("offers every matching row once the page is selected", async () => {
        const seen: unknown[] = [];
        const { part, parts, settle } = await mount([
          bulkActions([
            {
              key: "export",
              label: "Export",
              onClick: (ids, context) => {
                seen.push(ids.length, context);
              },
            },
          ]),
          statusBar(),
        ]);
        part<HTMLInputElement>("checkbox")!.click();
        await settle();
        expect(part("select-all-text")?.textContent).toContain("5");
        part<HTMLButtonElement>("select-all-button")!.click();
        await settle();
        expect(part("select-all-text")?.textContent).toContain("12");
        expect(part("bulk-bar")?.textContent).toContain("12 selected");
        expect(part("status-bar")?.textContent).toContain("12 selected");
        // The line a screen reader hears, without the button beside it.
        expect(part("select-all-text")?.getAttribute("role")).toBe("status");
        parts<HTMLButtonElement>("bulk-button")[0]!.click();
        await settle();
        expect(seen).toEqual([5, { allMatching: true, total: 12 }]);
      });

      it("asks before an action that declares a confirmation", async () => {
        const ran: number[] = [];
        const { part, parts, settle } = await mount([
          bulkActions([
            {
              key: "purge",
              label: "Purge",
              confirm: {
                title: "Purge?",
                message: (count) => `Purge ${String(count)}?`,
                confirmLabel: "Purge",
              },
              onClick: (ids) => {
                ran.push(ids.length);
              },
            },
          ]),
        ]);
        parts<HTMLInputElement>("checkbox")[1]!.click();
        await settle();
        parts<HTMLButtonElement>("bulk-button")[0]!.click();
        await settle();
        expect(ran).toEqual([1]);
        expect(part("bulk-bar")).toBeNull();
      });
    });

    describe(`the ${kit.name} Angular action icons and colours`, () => {
      const styled: RowAction<Person>[] = [
        { key: "open", label: "Open", icon: "✎", onClick: () => undefined },
        { key: "drop", label: "Drop", color: "red", onClick: () => undefined },
        { key: "keep", label: "Keep", onClick: () => undefined },
      ];
      /** What the kit's look hangs on, without the colour the host named. */
      const look = (button: HTMLElement) =>
        [
          button.className,
          button.style.cssText,
          button.dataset.appearance,
          button.hasAttribute("data-danger"),
        ].join("|");

      function expectDrawn(buttons: readonly HTMLElement[], strip: boolean) {
        const [open, drop, keep] = buttons;
        const shown = open!.textContent.replaceAll(/\s+/g, " ").trim();
        expect(shown).toBe(strip ? "✎" : "✎ Open");
        expect(open!.getAttribute("aria-label") ?? "Open").toBe("Open");
        // Unstyled leaves every look to the host, which reads the colour.
        expect(drop!.dataset.color).toBe("red");
        if (kit.name !== "angular-unstyled") {
          expect(look(drop!)).not.toBe(look(keep!));
        }
      }

      it("draws them in the row's strip and in its menu", async () => {
        const strip = await mount([rowActions(styled)]);
        expectDrawn(
          strip.parts("action-button", strip.part("actions-cell")!),
          true
        );
        strip.fixture.destroy();
        document.body.innerHTML = "";

        const menu = await mount([rowActions(styled, { layout: "menu" })]);
        const trigger = menu.part("row-actions-trigger")!;
        trigger.focus();
        trigger.click();
        await menu.settle();
        await vi.waitFor(() => {
          const items = menu.parts("action-button");
          expect(items.length).toBeGreaterThanOrEqual(3);
          expectDrawn(items.slice(0, 3), false);
        });
      });

      it("draws them in the selection bar", async () => {
        const { part, parts, settle } = await mount([
          bulkActions(
            styled.map(({ key, label, icon, color }) => ({
              key,
              label,
              icon,
              color,
              onClick: () => undefined,
            }))
          ),
        ]);
        part<HTMLInputElement>("checkbox")!.click();
        await settle();
        expectDrawn(parts("bulk-button"), false);
      });
    });

    describe(`the ${kit.name} Angular row actions`, () => {
      const edits: string[] = [];
      const actions: RowAction<Person>[] = [
        {
          key: "edit",
          label: "Edit",
          onClick: (row) => {
            edits.push(row.id);
          },
        },
        {
          key: "blocked",
          label: "Blocked",
          disabledReason: (row) => (row.id === "1" ? "Locked" : undefined),
          onClick: () => undefined,
        },
        {
          key: "gone",
          label: "Gone",
          isHidden: () => true,
          onClick: () => undefined,
        },
      ];

      beforeEach(() => {
        edits.length = 0;
      });

      it("adds an actions column with the host's actions, then Duplicate and Delete", async () => {
        const duplicated: string[] = [];
        const deleted: string[] = [];
        const { part, parts, settle } = await mount([
          rowActions(actions, {
            onDuplicateRow: (row) => duplicated.push(row.id),
            onDeleteRow: (row: Person) => deleted.push(row.id),
          }),
        ]);
        expect(part("actions-header")?.textContent?.trim()).toBe("Actions");
        const buttons = parts<HTMLButtonElement>(
          "action-button",
          part("actions-cell") ?? undefined
        );
        expect(buttons.map((button) => button.textContent?.trim())).toEqual([
          "Edit",
          "Blocked",
          "Duplicate row",
          "Delete row",
        ]);
        expect(buttons[1]?.disabled).toBe(true);
        buttons[0]!.click();
        buttons[2]!.click();
        buttons[3]!.click();
        await settle();
        expect(edits).toEqual(["1"]);
        expect(duplicated).toEqual(["1"]);
        expect(deleted).toEqual(["1"]);
      });

      it("says why an action is blocked in the kit's tooltip, which rowActions() brings", async () => {
        const blocked = (root: ParentNode) =>
          [
            ...root.querySelectorAll<HTMLElement>(kitSelector("action-button")),
          ].find((button) => button.getAttribute("aria-label") === "Blocked")!;
        const composed = await mount([rowActions(actions)]);
        const own = blocked(composed.element);
        expect(own.title).toBe("Locked");
        expect(own.closest("adapt-row-action-hint") !== null).toBe(
          TOOLTIP_KITS.has(kit.name)
        );
        composed.fixture.destroy();
        document.body.innerHTML = "";

        // Beside rowPinning(), which brings the buttons alone, a feature
        // written by hand says it with the button's own title.
        const plain = await mount([
          rowPinning(),
          feature("mine", { rowActions: actions }),
        ]);
        const native = blocked(plain.element);
        expect(native.title).toBe("Locked");
        expect(native.closest("adapt-row-action-hint")).toBeNull();
        // A title shows only where the pointer reaches the button.
        if (NO_POINTER_KITS.has(kit.name)) {
          expect(own.style.pointerEvents).toBe("");
          expect(native.style.pointerEvents).toBe("auto");
        }
      });

      it("asks before deleting a row, and deletes only on yes", async () => {
        const deleted: string[] = [];
        const { fixture, parts, settle } = await mount([
          rowActions([], {
            onDeleteRow: (row: Person) => deleted.push(row.id),
          }),
        ]);
        const remove = async () => {
          parts<HTMLButtonElement>("action-button")[1]!.click();
          await settle();
        };
        fixture.componentRef.setInput("answer", "no");
        await remove();
        expect(fixture.componentInstance.asked).toHaveLength(1);
        expect(deleted).toEqual([]);
        fixture.componentRef.setInput("answer", "yes");
        await remove();
        expect(fixture.componentInstance.asked).toHaveLength(2);
        expect(deleted).toEqual(["2"]);
      });

      it("deletes without asking when confirmDeleteRow is false", async () => {
        const deleted: string[] = [];
        const { fixture, parts, settle } = await mount([
          rowActions([], {
            onDeleteRow: (row: Person) => deleted.push(row.id),
            confirmDeleteRow: false,
          }),
        ]);
        fixture.componentRef.setInput("answer", "no");
        parts<HTMLButtonElement>("action-button")[1]!.click();
        await settle();
        expect(fixture.componentInstance.asked).toEqual([]);
        expect(deleted).toEqual(["2"]);
      });

      it("builds a row's menu items when its menu opens", async () => {
        const create = vi.spyOn(document, "createElement");
        const buttons = () =>
          create.mock.calls.filter(([name]) => name === "button").length;
        const { parts, settle } = await mount([
          rowActions(actions, { layout: "menu" }),
        ]);
        const triggers = parts<HTMLElement>("row-actions-trigger");
        expect(triggers).toHaveLength(5);
        const closed = buttons();
        triggers[0]!.click();
        await settle();
        await vi.waitFor(() => {
          expect(
            document.querySelectorAll('[data-adapttable-part="action-button"]')
          ).toHaveLength(2);
        });
        expect(buttons() - closed).toBe(2);
        create.mockRestore();
      });

      it("names a row's open menu as its trigger is named", async () => {
        const { parts, settle } = await mount([
          rowActions(actions, { layout: "menu" }),
        ]);
        const trigger = parts<HTMLElement>("row-actions-trigger")[0]!;
        trigger.click();
        await settle();
        await vi.waitFor(() => {
          const item = document.querySelector(
            '[data-adapttable-part="action-button"]'
          );
          const menu = item?.closest("[role='menu'],[role='dialog'],details");
          // A native disclosure is named by its summary, the trigger itself.
          const named =
            menu?.localName === "details"
              ? menu.querySelector("summary")
              : menu;
          expect(named?.getAttribute("aria-label")).toBe(
            trigger.getAttribute("aria-label")
          );
        });
      });

      it("gives the open menu's list the host's class", async () => {
        const { parts, settle } = await mount([
          rowActions(actions, { layout: "menu" }),
        ]);
        parts<HTMLElement>("row-actions-trigger")[0]!.click();
        await settle();
        await vi.waitFor(() => {
          expect(
            document.querySelectorAll(
              '.host-list [data-adapttable-part="action-button"]'
            )
          ).toHaveLength(2);
        });
      });

      it("puts the actions on each phone card", async () => {
        const { parts } = await mount([rowActions(actions)], true);
        expect(parts("card-actions")).toHaveLength(5);
      });
    });

    describe("host-owned additions", () => {
      it.each([false, true])(
        "adds rows from the toolbar with mobile=%s",
        async (mobile) => {
          const add = vi.fn();
          const { part, settle } = await mount(
            [rowActions([], { onAddRow: add })],
            mobile
          );
          const button = part<HTMLButtonElement>("add-row")!;
          expect(button.textContent?.trim()).toBe("Add row");
          button.click();
          await settle();
          expect(add).toHaveBeenCalledOnce();
        }
      );
    });
  });
}
