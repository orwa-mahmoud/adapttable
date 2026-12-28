import { type AdaptTableFeature, type ColumnDef } from "@adapttable/angular";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component, effect, Injector, input, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, vi } from "vitest";

import type { AngularKitUnderTest } from "../kit";

/**
 * The shared `rowEditing.test.ts` suite: behaviour every Angular kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function rowEditingTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const {
    batchEditing,
    cellNavigation,
    dirtyIndicators,
    editHistory,
    editing,
    rowActions,
    rowEditing,
  } = kit.features;
  return collectConformanceTests(({ describe, it, afterEach }) => {
    /**
     * Row editing through the each kit table — one patch per save, on desktop
     * rows and phone cards.
     */

    interface Task {
      id: string;
      title: string;
      points: number;
    }

    const ROWS: Task[] = [
      { id: "1", title: "Ship", points: 3 },
      { id: "2", title: "Test", points: 5 },
    ];

    const COLS: ColumnDef<Task>[] = [
      {
        key: "title",
        header: "Title",
        accessor: (r) => r.title,
        editable: true,
      },
      {
        key: "points",
        header: "Points",
        accessor: (r) => r.points,
        editable: true,
        editor: "number",
      },
    ];

    function all(name: string): HTMLElement[] {
      return [...document.querySelectorAll<HTMLElement>(kitSelector(name))];
    }

    function one(name: string): HTMLElement {
      const found = all(name);
      expect(found, name).toHaveLength(1);
      return found[0]!;
    }

    function editors(): HTMLInputElement[] {
      return all("edit-cell-editor") as HTMLInputElement[];
    }

    function type(field: HTMLInputElement, value: string): void {
      field.value = value;
      field.dispatchEvent(new Event("input"));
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
        />
      `,
    })
    class Host {
      readonly features = input<readonly AdaptTableFeature[]>([]);
      readonly mobile = input<boolean | undefined>(undefined);
      readonly data = ROWS;
      readonly columns = COLS;
      readonly rowKey = (row: Task) => row.id;
    }

    async function mount(
      features: readonly AdaptTableFeature[],
      mobile?: boolean
    ) {
      const fixture = TestBed.createComponent(Host);
      fixture.componentRef.setInput("features", features);
      fixture.componentRef.setInput("mobile", mobile);
      document.body.append(fixture.nativeElement as HTMLElement);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      return () => fixture.whenStable();
    }

    afterEach(() => {
      document.body.replaceChildren();
    });

    describe(`row editing (${kit.name} Angular)`, () => {
      it("opens every editable field of the row and focuses the first", async () => {
        const settle = await mount([rowEditing(vi.fn())]);
        all("row-edit-begin")[0]!.click();
        await settle();
        expect(editors().map((field) => field.value)).toEqual(["Ship", "3"]);
        expect(
          editors().map((field) => field.getAttribute("aria-label"))
        ).toEqual(["Edit cell: Title", "Edit cell: Points"]);
        expect(document.activeElement).toBe(editors()[0]);
        expect(all("row-edit-begin")).toHaveLength(1);
        expect(one("row-edit-save").getAttribute("aria-label")).toBe(
          "Save row"
        );
        expect(one("row-edit-cancel").getAttribute("aria-label")).toBe(
          "Cancel"
        );
      });

      it.each(["row", "batch"])(
        "tells a screen reader why a field of a %s was refused",
        async (unit) => {
          const refuse = vi.fn();
          const options = {
            validateRow: (row: Task) =>
              row.title === "" ? "A title is required" : undefined,
          };
          const settle = await mount([
            unit === "row"
              ? rowEditing<Task>(refuse, options)
              : batchEditing<Task>(refuse, options),
          ]);
          if (unit === "row") all("row-edit-begin")[0]!.click();
          await settle();
          type(editors()[0]!, "");
          await settle();
          one(unit === "row" ? "row-edit-save" : "batch-edit-save").click();
          await settle();
          expect(refuse).not.toHaveBeenCalled();
          await vi.waitFor(() => {
            expect(editors()[0]!.getAttribute("aria-invalid")).toBe("true");
          });
          const message = editors()[0]!
            .getAttribute("aria-describedby")!
            .split(" ")
            .map((id) => document.getElementById(id)?.textContent.trim());
          expect(message).toContain("A title is required");
        }
      );

      it("has the first field ready for a key pressed right after Edit", async () => {
        await mount([rowEditing(vi.fn())]);
        const begin = all("row-edit-begin")[0]!;
        begin.focus();
        begin.click();
        // No frame passes between the press and the next key.
        expect(document.activeElement).toBe(editors()[0]);
      });

      it("opens for a press the host makes from an effect of its own", async () => {
        const settle = await mount([rowEditing(vi.fn())]);
        const asked = signal(false);
        const failed = vi.spyOn(console, "error");
        effect(
          () => {
            if (asked()) all("row-edit-begin")[0]!.click();
          },
          { injector: TestBed.inject(Injector) }
        );
        asked.set(true);
        await settle();
        expect(editors()).toHaveLength(2);
        expect(failed).not.toHaveBeenCalled();
        failed.mockRestore();
      });

      it("has it ready as well after a host action that opens the row", async () => {
        await mount([
          rowEditing(vi.fn()),
          rowActions<Task>([{ key: "edit", label: "Change", editsRow: true }]),
        ]);
        const change = [...document.querySelectorAll("button")].find(
          (button) => button.textContent.trim() === "Change"
        )!;
        change.focus();
        change.click();
        expect(document.activeElement).toBe(editors()[0]);
      });

      it("has a cell's editor ready for a key pressed right after Enter", async () => {
        await mount([cellNavigation(), editing(vi.fn())]);
        const cell = document.querySelector<HTMLElement>(
          '[data-row-id="1"] td[data-column-key="title"]'
        )!;
        cell.focus();
        cell.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "Enter",
            bubbles: true,
            cancelable: true,
          })
        );
        expect(document.activeElement).toBe(editors()[0]);
      });

      it("leaves the focus on the field the reader types in", async () => {
        const settle = await mount([rowEditing(vi.fn())]);
        all("row-edit-begin")[0]!.click();
        await settle();
        const second = editors()[1]!;
        second.focus();
        type(second, "8");
        await settle();
        expect(document.activeElement).toBe(second);
        type(editors()[0]!, "Sail");
        await settle();
        expect(document.activeElement).toBe(second);
      });

      it("holds each cell's own edit button under the field, so the row keeps its size", async () => {
        const settle = await mount([editing(vi.fn()), rowEditing(vi.fn())]);
        const idle = all("edit-cell-activate").slice(0, 2);
        const texts = idle.map((button) => button.textContent.trim());
        all("row-edit-begin")[0]!.click();
        await settle();
        const held = editors().map((field) =>
          field.closest("td")!.querySelector(kitSelector("edit-cell-activate"))
        );
        expect(held.map((button) => button?.textContent.trim())).toEqual(texts);
        for (const button of held) {
          const layer = button!.closest<HTMLElement>("[aria-hidden='true']");
          expect(layer?.style.visibility).toBe("hidden");
        }
      });

      it("throws the drafts away on cancel", async () => {
        const onRowEdit = vi.fn();
        const settle = await mount([rowEditing(onRowEdit)]);
        all("row-edit-begin")[0]!.click();
        await settle();
        type(editors()[0]!, "Ship it");
        await settle();
        one("row-edit-cancel").click();
        await settle();
        expect(onRowEdit).not.toHaveBeenCalled();
        expect(editors()).toHaveLength(0);

        all("row-edit-begin")[0]!.click();
        await settle();
        expect(editors()[0]!.value).toBe("Ship");
      });

      it("draws the label as text when the host turns the glyph off", async () => {
        await mount([rowEditing(vi.fn(), { rowEditIcons: { begin: false } })]);
        const begin = all("row-edit-begin")[0]!;
        expect(begin.querySelector("svg")).toBeNull();
        expect(begin.textContent.trim()).toBe("Edit row");
        expect(begin.hasAttribute("title")).toBe(false);
      });

      it("lets a host action that opens the row replace the begin control", async () => {
        const onRowEdit = vi.fn();
        const settle = await mount([
          rowEditing(onRowEdit),
          rowActions<Task>([{ key: "edit", label: "Change", editsRow: true }]),
        ]);
        expect(all("row-edit-begin")).toHaveLength(0);
        const change = [...document.querySelectorAll("button")].filter(
          (button) => button.textContent.trim() === "Change"
        );
        expect(change).toHaveLength(2);
        change[1]!.click();
        await settle();
        expect(editors().map((field) => field.value)).toEqual(["Test", "5"]);
        type(editors()[0]!, "Tested");
        await settle();
        one("row-edit-save").click();
        await settle();
        expect(onRowEdit).toHaveBeenCalledExactlyOnceWith(ROWS[1], {
          title: "Tested",
        });
      });

      it("edits a row from its phone card", async () => {
        const onRowEdit = vi.fn();
        const settle = await mount([rowEditing(onRowEdit)], true);
        expect(all("card")).toHaveLength(2);
        const begin = all("card")[0]!.querySelector<HTMLElement>(
          kitSelector("row-edit-begin")
        );
        expect(begin).not.toBeNull();
        begin!.click();
        await settle();
        type(editors()[0]!, "Ship it");
        await settle();
        one("row-edit-save").click();
        await settle();
        expect(onRowEdit).toHaveBeenCalledExactlyOnceWith(ROWS[0], {
          title: "Ship it",
        });
      });

      it("reports a saved row's changed cells as unsaved until the host keeps them", async () => {
        for (const unit of ["row", "batch"] as const) {
          let keep: (() => void) | undefined;
          const save = () =>
            new Promise<void>((resolve) => {
              keep = resolve;
            });
          const counts: number[] = [];
          const watched = {
            onDirtyChange: ({ count }: { readonly count: number }) => {
              counts.push(count);
            },
          };
          const settle = await mount([
            unit === "row"
              ? rowEditing(save, watched)
              : batchEditing(save, watched),
            dirtyIndicators(),
          ]);
          if (unit === "row") all("row-edit-begin")[0]!.click();
          await settle();
          type(editors()[0]!, "Sail");
          await settle();
          one(unit === "row" ? "row-edit-save" : "batch-edit-save").click();
          await vi.waitFor(() => {
            expect(counts.at(-1), unit).toBe(1);
          });
          expect(document.querySelectorAll("[data-dirty]").length, unit).toBe(
            1
          );
          keep?.();
          await vi.waitFor(() => {
            expect(counts.at(-1), unit).toBe(0);
          });
          document.body.replaceChildren();
        }
      });

      it("undoes a saved row as one gesture through the cell callback", async () => {
        const wrote: [string, string, unknown][] = [];
        let undo: (() => number) | undefined;
        const settle = await mount([
          editing((row: Task, key: string, value: unknown) => {
            wrote.push([row.id, key, value]);
          }),
          rowEditing(vi.fn()),
          editHistory({
            onChange: (history) => {
              undo = history.canUndo ? history.undo : undefined;
            },
          }),
        ]);
        all("row-edit-begin")[0]!.click();
        await settle();
        type(editors()[0]!, "Sail");
        type(editors()[1]!, "8");
        await settle();
        one("row-edit-save").click();
        await vi.waitFor(() => {
          expect(undo).toBeDefined();
        });
        undo!();
        expect(wrote).toHaveLength(2);
        expect(wrote).toContainEqual(["1", "title", "Ship"]);
        expect(wrote).toContainEqual(["1", "points", 3]);
        await settle();
        expect(undo).toBeUndefined();
      });

      it("draws no row controls without the feature", async () => {
        await mount([]);
        expect(all("row-edit-begin")).toHaveLength(0);
        expect(all("actions-header")).toHaveLength(0);
      });
    });
  });
}
