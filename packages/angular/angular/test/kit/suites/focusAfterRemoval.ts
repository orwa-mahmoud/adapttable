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
 * The shared `focusAfterRemoval.test.ts` suite: where the keyboard goes when
 * the control it pressed is gone, in every Angular kit.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function focusAfterRemovalTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const {
    batchEditing,
    bulkActions,
    collapsibleColumnGroups,
    columnMenu,
    editHistory,
    editing,
    exportCsv,
    filters,
    findInTable,
    grouping,
    groupingPanel,
    print,
    rowActions,
    rowEditing,
    rowPinning,
    rowReorder,
    savedViews,
    selection,
    undoRedoButtons,
  } = kit.features;
  return collectConformanceTests(({ describe, it, afterEach }) => {
    interface Row {
      id: string;
      name: string;
      team: string;
    }
    const ROWS: Row[] = [
      { id: "1", name: "Ada", team: "Core" },
      { id: "2", name: "Bea", team: "Core" },
    ];
    const COLUMNS: ColumnDef<Row>[] = [
      { key: "name", header: "Name", groupable: true },
      {
        key: "team",
        header: "Team",
        groupable: true,
        editable: true,
        group: "Work",
      },
      {
        key: "seat",
        header: "Seat",
        accessor: (row) => row.id,
        group: "Work",
      },
    ];

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [data]="data()"
          [columns]="columns"
          [rowKey]="rowKey"
          [forceMobile]="false"
          [defaults]="defaults()"
          [features]="features()"
        />
      `,
    })
    class Host {
      readonly features = input<readonly AdaptTableFeature[]>([]);
      readonly defaults = input<{ extra?: Record<string, string> }>({});
      readonly data = input<readonly Row[]>(ROWS);
      readonly columns = COLUMNS;
      readonly rowKey = (row: Row) => row.id;
    }

    const all = (name: string, root: ParentNode = document) => [
      ...root.querySelectorAll<HTMLElement>(kitSelector(name)),
    ];
    const first = (name: string) => all(name)[0]!;
    const buttons = (root: ParentNode) => [
      ...root.querySelectorAll<HTMLElement>("button"),
    ];
    const inTheTable = () =>
      document.activeElement !== document.body &&
      first("root").contains(document.activeElement);

    /** What a browser does to a button that is disabled while it is focused. */
    function dropFocus(): void {
      const elsewhere = document.createElement("button");
      document.body.append(elsewhere);
      elsewhere.focus();
      elsewhere.remove();
      expect(document.activeElement).toBe(document.body);
    }

    async function mount(
      features: readonly AdaptTableFeature[],
      extra?: Record<string, string>
    ) {
      const fixture = TestBed.createComponent(Host);
      fixture.componentRef.setInput("features", features);
      if (extra) fixture.componentRef.setInput("defaults", { extra });
      document.body.append(fixture.nativeElement as HTMLElement);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      return async (control: HTMLElement) => {
        // ngx-bootstrap draws a panel hidden until it is placed.
        await vi.waitFor(() => {
          expect(getComputedStyle(control).visibility).not.toBe("hidden");
        });
        control.focus();
        expect(document.activeElement).toBe(control);
        control.click();
        await fixture.whenStable();
      };
    }

    afterEach(() => {
      document.body.replaceChildren();
    });

    describe(`focus after a control is gone (${kit.name} Angular)`, () => {
      it("is in the editor within the press that opens it", async () => {
        await mount([editing<Row>(vi.fn())]);
        const opener = first("edit-cell-activate");
        opener.focus();
        opener.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "Enter",
            bubbles: true,
            cancelable: true,
          })
        );
        // The next key may follow before the browser draws again.
        expect(first("edit-cell-editor").contains(document.activeElement)).toBe(
          true
        );
      });

      it("stays in an open editor while live data moves its row, and by it once the row is gone", async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.componentRef.setInput("features", [
          editing<Row>(() => undefined),
        ]);
        document.body.append(fixture.nativeElement as HTMLElement);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        const receive = async (rows: readonly Row[]) => {
          fixture.componentRef.setInput("data", rows);
          await fixture.whenStable();
        };
        for (const [edited, other] of [ROWS, [...ROWS].reverse()] as const) {
          await receive(ROWS);
          all(
            "edit-cell-activate",
            document.querySelector(`[data-row-id="${edited!.id}"]`)!
          )[0]!.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
          await fixture.whenStable();
          const editor = first("edit-cell-editor");
          editor.focus();
          await receive([...ROWS].reverse());
          expect(document.activeElement).toBe(editor);
          await receive(ROWS);
          expect(document.activeElement).toBe(editor);
          await receive([other!]);
          expect(all("edit-cell-editor")).toHaveLength(0);
          expect(
            document.activeElement?.closest<HTMLElement>("[data-row-id]")
              ?.dataset.rowId
          ).toBe(other!.id);
        }
      });

      it("ends the move of a held row that leaves the data", async () => {
        const moved = vi.fn();
        const fixture = TestBed.createComponent(Host);
        fixture.componentRef.setInput("features", [rowReorder<Row>(moved)]);
        document.body.append(fixture.nativeElement as HTMLElement);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        const press = async (key: string) => {
          first("row-reorder-handle").dispatchEvent(
            new KeyboardEvent("keydown", { key, bubbles: true })
          );
          await fixture.whenStable();
        };
        const marked = () =>
          document.querySelectorAll("[data-dragging],[data-drop]").length;
        await press(" ");
        await press("ArrowDown");
        expect(marked()).toBeGreaterThan(0);
        fixture.componentRef.setInput("data", [ROWS[1]]);
        await fixture.whenStable();
        expect(marked()).toBe(0);
        expect(document.body.textContent).toContain("Reorder cancelled");
        expect(moved).not.toHaveBeenCalled();
      });

      it("asks about a move into another group, and goes back to the table when its row leaves", async () => {
        const moved = vi.fn();
        const fixture = TestBed.createComponent(Host);
        fixture.componentRef.setInput("features", [
          grouping("name"),
          rowReorder<Row>(vi.fn(), {
            movePolicy: "confirm",
            onGroupMove: moved,
          }),
        ]);
        document.body.append(fixture.nativeElement as HTMLElement);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        const press = async (key: string) => {
          (document.activeElement ?? document.body).dispatchEvent(
            new KeyboardEvent("keydown", { key, bubbles: true })
          );
          await fixture.whenStable();
        };
        const handle = first("row-reorder-handle");
        const held =
          handle.closest<HTMLElement>("[data-row-id]")!.dataset.rowId;
        handle.focus();
        await press(" ");
        // Past the rows of its own group, into the next one.
        for (let step = 0; step < 2; step += 1) await press("ArrowDown");
        await press(" ");
        await vi.waitFor(() => {
          expect(all("row-move-confirmation")).toHaveLength(1);
        });
        const answers = buttons(first("row-move-confirmation"));
        answers.at(-1)!.focus();
        expect(answers).toContain(document.activeElement);
        fixture.componentRef.setInput(
          "data",
          ROWS.filter((row) => row.id !== held)
        );
        await fixture.whenStable();
        await vi.waitFor(() => {
          expect(all("row-move-confirmation")).toHaveLength(0);
          expect(inTheTable()).toBe(true);
        });
        expect(moved).not.toHaveBeenCalled();
      });

      it("stays among the filter chips, then in the table", async () => {
        const press = await mount(
          [
            filters([
              { key: "name", type: "text", label: "Name" },
              { key: "team", type: "text", label: "Team" },
            ]),
          ],
          { name: "a", team: "Core" }
        );
        const removes = () => buttons(first("chips"));
        await press(removes()[0]!);
        await vi.waitFor(() => {
          expect(first("chips").contains(document.activeElement)).toBe(true);
        });
        await press(removes().at(-1)!);
        await vi.waitFor(() => {
          expect(all("chips")).toHaveLength(0);
          expect(inTheTable()).toBe(true);
        });
      });

      it("stays in the table when the selection bar clears itself", async () => {
        const press = await mount([
          selection({ defaultSelectedIds: ["1"] }),
          bulkActions([
            { key: "archive", label: "Archive", onClick: () => undefined },
          ]),
        ]);
        const clear = buttons(first("bulk-bar")).find((button) =>
          button.textContent?.includes("Clear all")
        );
        await press(clear!);
        await vi.waitFor(() => {
          expect(all("bulk-bar")).toHaveLength(0);
          expect(inTheTable()).toBe(true);
        });
      });

      it("stays in the table when a batch of edits is dropped", async () => {
        const press = await mount([batchEditing(() => undefined)]);
        const editor = first("edit-cell-editor") as HTMLInputElement;
        editor.value = "Web";
        editor.dispatchEvent(new Event("input"));
        await vi.waitFor(() => {
          expect(all("batch-edit-cancel")).toHaveLength(1);
        });
        await press(first("batch-edit-cancel"));
        await vi.waitFor(() => {
          expect(all("batch-edit-bar")).toHaveLength(0);
          expect(inTheTable()).toBe(true);
        });
      });

      it.each(["row-edit-save", "row-edit-cancel", "Escape"])(
        "goes back to the row's Edit button when its edit ends (%s)",
        async (end) => {
          const press = await mount([rowEditing<Row>(() => undefined)]);
          await press(all("row-edit-begin")[1]!);
          await vi.waitFor(() => {
            expect(all("edit-cell-editor").length).toBeGreaterThan(0);
          });
          if (end === "Escape") {
            const editor = first("edit-cell-editor");
            editor.focus();
            editor.dispatchEvent(
              new KeyboardEvent("keydown", {
                key: end,
                bubbles: true,
                cancelable: true,
              })
            );
          } else {
            await press(first(end));
          }
          await vi.waitFor(() => {
            expect(all("edit-cell-editor")).toHaveLength(0);
            expect(document.activeElement).toBe(all("row-edit-begin")[1]);
          });
        }
      );

      it("stays in the strip when a grouping is taken away", async () => {
        const press = await mount([groupingPanel(["team", "name"])]);
        await press(all("grouping-chip-remove")[0]!);
        await vi.waitFor(() => {
          expect(all("grouping-chip-remove")).toHaveLength(1);
          expect(first("grouping-panel").contains(document.activeElement)).toBe(
            true
          );
        });
      });

      it("stays on the column when one of its actions closes the list", async () => {
        const press = await mount([columnMenu()]);
        await press(first("column-menu-button"));
        const item = all("column-menu-item")[0]!;
        await press(all("column-menu-more", item)[0]!);
        const action = all("column-menu-action", item).find(
          (entry) =>
            !entry.matches(":disabled") &&
            !entry.textContent?.includes("Rename")
        );
        await press(action!);
        await vi.waitFor(() => {
          expect(all("column-menu-submenu")).toHaveLength(0);
          expect(item.contains(document.activeElement)).toBe(true);
        });
      });

      it("follows a row to where it is pinned, and back", async () => {
        const press = await mount([rowPinning()]);
        const row = (id: string) =>
          document.querySelector<HTMLElement>(`[data-row-id="${id}"]`)!;
        await press(all("action-button", row("2"))[0]!);
        expect(row("2").dataset.rowPin).toBe("top");
        expect(row("2").contains(document.activeElement)).toBe(true);
        await press(all("action-button", row("2")).at(-1)!);
        expect(row("2").dataset.rowPin).toBeUndefined();
        expect(row("2").contains(document.activeElement)).toBe(true);
      });

      it("goes to the group that Show more reveals", async () => {
        const press = await mount([
          grouping<Row>("name", { groupPageSize: 1 }),
        ]);
        const more = document.querySelector<HTMLElement>(
          `${kitSelector("group-more")} button, button${kitSelector("group-more")}`
        )!;
        await press(more);
        expect(all("group-toggle")).toHaveLength(2);
        const revealed = all("group-toggle")[1]!;
        expect(
          document.activeElement === revealed ||
            revealed.contains(document.activeElement)
        ).toBe(true);
      });

      it("goes to Redo from the Undo that took back the last change, and back", async () => {
        const press = await mount([
          editing(() => undefined),
          editHistory(),
          undoRedoButtons(),
        ]);
        const cell = first("edit-cell-activate");
        await press(cell);
        cell.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        await vi.waitFor(() => {
          expect(all("edit-cell-editor")).toHaveLength(1);
        });
        const field = first("edit-cell-editor") as HTMLInputElement;
        field.value = "Edge";
        field.dispatchEvent(new Event("input", { bubbles: true }));
        field.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
        );
        await vi.waitFor(() => {
          expect(first("undo-button").matches(":disabled")).toBe(false);
        });
        await press(first("undo-button"));
        expect(first("undo-button").matches(":disabled")).toBe(true);
        expect(document.activeElement).toBe(first("redo-button"));
        await press(first("redo-button"));
        expect(document.activeElement).toBe(first("undo-button"));
      });

      it("stays among the filters when Clear all turns itself off", async () => {
        const press = await mount(
          [filters([{ key: "name", type: "text", label: "Name" }])],
          { name: "a" }
        );
        await press(first("filters-button"));
        const clear = first("filters-clear");
        await press(clear);
        expect(clear.matches(":disabled")).toBe(true);
        expect(document.activeElement).not.toBe(clear);
        expect(document.activeElement).not.toBe(document.body);
      });

      it.each(["Add condition", "Add group"])(
        "stays in the filter builder when entries are added (%s)",
        async (label) => {
          const press = await mount([
            filters([{ key: "name", type: "text", label: "Name" }]),
          ]);
          await press(first("filters-button"));
          if (all("filter-tree-actions").length === 0) {
            const advanced = [
              ...document.querySelectorAll<HTMLElement>(
                "button,summary,[role=button]"
              ),
            ].find((control) => control.textContent.includes("Advanced"));
            await press(advanced!);
          }
          const add = () =>
            buttons(document).find((button) =>
              button.textContent?.includes(label)
            )!;
          await vi.waitFor(() => {
            expect(add()).toBeDefined();
          });
          await press(add());
          const builder = () => first("filter-tree-group");
          expect(builder().contains(document.activeElement)).toBe(true);
          expect(document.activeElement?.matches(":disabled")).toBe(false);
          await press(add());
          expect(builder().contains(document.activeElement)).toBe(true);
        }
      );

      it("stays on the pin of a column that moves to an edge", async () => {
        const press = await mount([columnMenu()]);
        await press(first("column-menu-button"));
        const pin = () =>
          all("column-menu-pin").find((button) =>
            button.getAttribute("aria-label")?.endsWith(": Team")
          )!;
        await press(pin());
        expect(document.activeElement).toBe(pin());
        await press(pin());
        expect(document.activeElement).toBe(pin());
      });

      it("stays on the toggle of a column group that folds", async () => {
        const press = await mount([collapsibleColumnGroups()]);
        await press(first("column-group-toggle"));
        expect(first("column-group-toggle").getAttribute("aria-expanded")).toBe(
          "false"
        );
        expect(document.activeElement).toBe(first("column-group-toggle"));
        await press(first("column-group-toggle"));
        expect(document.activeElement).toBe(first("column-group-toggle"));
      });

      it("comes back to the export button once the file is built", async () => {
        let finish = () => undefined as void;
        const press = await mount([
          exportCsv({
            request: () =>
              new Promise<undefined>((resolve) => {
                finish = () => {
                  resolve(undefined);
                };
              }),
          }),
        ]);
        await press(first("export-csv-button"));
        const button = first("export-csv-button");
        expect(button.matches(":disabled")).toBe(true);
        dropFocus();
        finish();
        await vi.waitFor(() => {
          expect(first("export-csv-button").matches(":disabled")).toBe(false);
          expect(document.activeElement).toBe(first("export-csv-button"));
        });
      });

      it("comes back to the print button once the print frame is gone", async () => {
        const press = await mount([
          print(
            () => {
              const frame = document.createElement("iframe");
              document.body.append(frame);
              frame.focus();
              setTimeout(() => {
                frame.remove();
              }, 20);
            },
            { button: true }
          ),
        ]);
        await press(first("print-button"));
        await vi.waitFor(() => {
          expect(document.querySelector("iframe")).toBeNull();
          expect(document.activeElement).toBe(first("print-button"));
        });
      });

      it("goes back to the name field once a view is saved", async () => {
        const press = await mount([
          savedViews({ storageKey: "views", storage: null }),
        ]);
        await press(first("views-button"));
        const name = first("views-input") as HTMLInputElement;
        name.value = "Mine";
        name.dispatchEvent(new Event("input", { bubbles: true }));
        await vi.waitFor(() => {
          expect(first("views-save").matches(":disabled")).toBe(false);
        });
        await press(first("views-save"));
        expect(document.activeElement).toBe(name);
      });

      it("stays in the panel when a view is deleted", async () => {
        const held = new Map([
          [
            "views",
            JSON.stringify([
              { name: "Mine", search: "" },
              { name: "Team", search: "" },
            ]),
          ],
        ]);
        const press = await mount([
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
        await press(first("views-button"));
        const panel = first("views-panel");
        const remove = buttons(panel).find((button) =>
          button.getAttribute("aria-label")?.endsWith(": Mine")
        );
        await press(remove!);
        await vi.waitFor(() => {
          expect(panel.textContent).not.toContain("Mine");
          expect(panel.contains(document.activeElement)).toBe(true);
        });
      });

      it("goes back to the Saved views button when a view is applied", async () => {
        const held = JSON.stringify([{ name: "Mine", search: "" }]);
        const press = await mount([
          savedViews({
            storageKey: "views",
            storage: {
              getItem: () => held,
              setItem: () => undefined,
              removeItem: () => undefined,
            },
          }),
        ]);
        const opener = first("views-button");
        await press(opener);
        await press(first("views-item"));
        await vi.waitFor(() => {
          expect(opener.getAttribute("aria-expanded")).toBe("false");
          expect(document.activeElement).toBe(opener);
        });
      });

      it("goes back to the Filters button from Done", async () => {
        const press = await mount([
          filters([{ key: "name", type: "text", label: "Name" }]),
        ]);
        const opener = first("filters-button");
        await press(opener);
        const done = () =>
          document.querySelector<HTMLElement>(
            '[data-adapttable-part="filters-done"]'
          );
        await vi.waitFor(() => {
          expect(done()).not.toBeNull();
        });
        await press(done()!);
        await vi.waitFor(() => {
          expect(done()).toBeNull();
          expect(document.activeElement).toBe(opener);
        });
      });

      it("goes back to where find was opened from", async () => {
        const press = await mount([findInTable({ button: true })]);
        const opener = first("find-button");
        await press(opener);
        await vi.waitFor(() => {
          expect(first("find-bar").contains(document.activeElement)).toBe(true);
        });
        await press(first("find-close"));
        await vi.waitFor(() => {
          expect(all("find-bar")).toHaveLength(0);
          expect(document.activeElement).toBe(opener);
        });
      });

      it("goes back to the row menu's button once an action runs", async () => {
        const onClick = vi.fn();
        const press = await mount([
          rowActions<Row>([{ key: "open", label: "Open", onClick }], {
            layout: "menu",
          }),
        ]);
        const trigger = first("row-actions-trigger");
        await press(trigger);
        await vi.waitFor(() => {
          expect(all("action-button").length).toBeGreaterThan(0);
        });
        await press(first("action-button"));
        expect(onClick).toHaveBeenCalledOnce();
        await vi.waitFor(() => {
          expect(document.activeElement).toBe(trigger);
        });
      });
    });
  });
}
