import {
  type AdaptTableFeature,
  type CellEditHandler,
  type ColumnDef,
} from "@adapttable/angular";
import { type LabeledEditableCellEditorCtrl } from "@adapttable/angular/adapter";
import type { CustomCellEditorCtrl } from "@adapttable/core";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  type TemplateRef,
  viewChild,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, vi } from "vitest";

import { type AngularKitUnderTest, kitComponent } from "../kit";

/**
 * The shared `editableCell.test.ts` suite: behaviour every Angular kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function editableCellTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const { editing } = kit.features;
  return collectConformanceTests(({ describe, it, afterEach }) => {
    /**
     * Kit editable cell: focus, select options, and parsed value types.
     */

    interface Shift {
      id: string;
      name: string;
      approved: boolean;
      day: string;
      starts: string;
      logged: string;
      age: number;
      team: string;
    }

    const ROW: Shift = {
      id: "1",
      name: "Ada",
      approved: false,
      day: "2026-08-13",
      starts: "08:15",
      logged: "2026-03-14T08:15",
      age: 36,
      team: "web",
    };

    const COLUMNS: ColumnDef<Shift>[] = [
      { key: "name", accessor: (row) => row.name, editable: true },
      {
        key: "approved",
        accessor: (row) => row.approved,
        editable: true,
        editor: "boolean",
      },
      {
        key: "day",
        accessor: (row) => row.day,
        editable: true,
        editor: "date",
      },
      {
        key: "age",
        accessor: (row) => row.age,
        editable: true,
        editor: "number",
      },
      {
        key: "team",
        accessor: (row) => row.team,
        editable: true,
        editor: {
          type: "select",
          options: [
            { value: "core", label: "Core" },
            { value: "web", label: "Web" },
          ],
        },
      },
      {
        key: "starts",
        accessor: (row) => row.starts,
        editable: true,
        editor: "time",
      },
      {
        key: "logged",
        accessor: (row) => row.logged,
        editable: true,
        editor: "datetime",
      },
    ];

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [data]="[row]"
          [columns]="columns"
          [rowKey]="rowKey"
          [features]="features()"
          [forceMobile]="mobile()"
        />
      `,
    })
    class Host {
      readonly mobile = input(false);
      readonly row = ROW;
      readonly columns = COLUMNS;
      readonly rowKey = (row: Shift) => row.id;
      readonly features = input<readonly AdaptTableFeature[]>([]);
    }

    function part(name: string): HTMLElement | null {
      return document.querySelector(kitSelector(name));
    }

    function activates(): HTMLElement[] {
      return [
        ...document.querySelectorAll<HTMLElement>(
          kitSelector("edit-cell-activate")
        ),
      ];
    }

    function editor(): HTMLElement | null {
      return part("edit-cell-editor");
    }

    async function mount(
      onCellEdit: CellEditHandler<Shift>,
      options?: Parameters<typeof editing<Shift>>[1]
    ) {
      const fixture = TestBed.createComponent(Host);
      fixture.componentRef.setInput("features", [editing(onCellEdit, options)]);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      document.body.append(fixture.nativeElement as HTMLElement);
      return {
        fixture,
        settle: async () => {
          fixture.detectChanges();
          await fixture.whenStable();
        },
      };
    }

    afterEach(() => {
      document.body.replaceChildren();
    });

    describe("AdaptEditableCell", () => {
      it("keeps arrow keys on the editor so caret moves without grid focus", async () => {
        const onCellEdit = vi.fn();
        const { settle } = await mount(onCellEdit as CellEditHandler<Shift>);
        activates()[0]!.dispatchEvent(
          new MouseEvent("dblclick", { bubbles: true })
        );
        await settle();
        const input = editor() as HTMLInputElement;
        expect(input).not.toBeNull();
        input.focus();
        input.setSelectionRange(1, 1);
        const arrow = new KeyboardEvent("keydown", {
          key: "ArrowLeft",
          bubbles: true,
          cancelable: true,
        });
        const stopped = vi.spyOn(arrow, "stopPropagation");
        input.dispatchEvent(arrow);
        expect(stopped).toHaveBeenCalled();
        expect(document.activeElement).toBe(input);
        expect(onCellEdit).not.toHaveBeenCalled();
      });

      it("hands the host the date string for a date editor", async () => {
        const onCellEdit = vi.fn();
        const { settle } = await mount(onCellEdit as CellEditHandler<Shift>);
        activates()[2]!.dispatchEvent(
          new MouseEvent("dblclick", { bubbles: true })
        );
        await settle();
        const input = editor() as HTMLInputElement;
        expect(input.type).toBe("date");
        expect(input.value).toBe("2026-08-13");
        input.value = "2026-09-01";
        input.dispatchEvent(new Event("input"));
        input.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
        );
        await settle();
        expect(onCellEdit).toHaveBeenCalledExactlyOnceWith(
          ROW,
          "day",
          "2026-09-01"
        );
      });

      it.each([
        ["starts", "time", "08:15", "09:30"],
        ["logged", "datetime-local", "2026-03-14T08:15", "2026-03-15T09:30"],
      ] as const)(
        "opens %s in a %s field and hands the host the new value",
        async (key, type, seed, next) => {
          const onCellEdit = vi.fn();
          const { settle } = await mount(onCellEdit as CellEditHandler<Shift>);
          const at = COLUMNS.findIndex((column) => column.key === key);
          activates()[at]!.dispatchEvent(
            new MouseEvent("dblclick", { bubbles: true })
          );
          await settle();
          const input = editor() as HTMLInputElement;
          expect(input.type).toBe(type);
          expect(input.value).toBe(seed);
          input.value = next;
          input.dispatchEvent(new Event("input"));
          input.dispatchEvent(
            new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
          );
          await settle();
          expect(onCellEdit).toHaveBeenCalledExactlyOnceWith(ROW, key, next);
        }
      );

      it("leaves the focus where the reader puts it after composing a word", async () => {
        const { settle } = await mount(() => undefined);
        activates()[0]!.dispatchEvent(
          new MouseEvent("dblclick", { bubbles: true })
        );
        await settle();
        const field = editor() as HTMLInputElement;
        field.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "Enter",
            isComposing: true,
            bubbles: true,
          })
        );
        await settle();
        expect(editor()).toBe(field);
        const elsewhere = document.createElement("button");
        document.body.append(elsewhere);
        elsewhere.focus();
        await vi.waitFor(() => {
          expect(editor()).toBeNull();
        });
        await settle();
        expect(document.activeElement).toBe(elsewhere);
      });

      it("shows a running check and its answer on the editor in a phone card", async () => {
        const answers: ((reason: string | undefined) => void)[] = [];
        const onCellEdit = vi.fn();
        const { fixture, settle } = await mount(
          onCellEdit as CellEditHandler<Shift>,
          {
            validateRow: () =>
              new Promise<string | undefined>((resolve) => {
                answers.push(resolve);
              }),
          }
        );
        fixture.componentRef.setInput("mobile", true);
        await settle();
        activates()[0]!.dispatchEvent(
          new MouseEvent("dblclick", { bubbles: true })
        );
        await settle();
        const card = part("card")!;
        const field = () => editor() as HTMLInputElement;
        expect(card.contains(field())).toBe(true);
        const save = async (text: string) => {
          field().value = text;
          field().dispatchEvent(new Event("input"));
          field().dispatchEvent(
            new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
          );
          await settle();
        };
        await save("Grace");
        expect(field().getAttribute("aria-busy")).toBe("true");
        answers[0]!("Name is taken");
        await vi.waitFor(() => {
          expect(field().getAttribute("aria-invalid")).toBe("true");
        });
        expect(field().hasAttribute("aria-busy")).toBe(false);
        expect(card.textContent).toContain("Name is taken");
        await save("Hedy");
        answers[1]!(undefined);
        await vi.waitFor(() => {
          expect(editor()).toBeNull();
        });
        expect(onCellEdit).toHaveBeenCalledExactlyOnceWith(ROW, "name", "Hedy");
      });
    });

    it.each([false, true])(
      "asks nothing of the rows while a letter is typed, in cards: %s",
      async (mobile) => {
        const rowClassName = vi.fn(() => "row");
        const name = vi.fn((row: Shift) => row.name);
        const fixture = TestBed.createComponent(AdaptDataTable);
        fixture.componentRef.setInput("data", [ROW, { ...ROW, id: "2" }]);
        fixture.componentRef.setInput("columns", [
          { key: "name", accessor: name, editable: true },
        ]);
        fixture.componentRef.setInput("rowKey", (row: Shift) => row.id);
        fixture.componentRef.setInput("forceMobile", mobile);
        fixture.componentRef.setInput("features", [
          kit.features.cards(),
          kit.features.rowAppearance({ rowClassName }),
          editing(vi.fn()),
        ]);
        document.body.append(fixture.nativeElement as HTMLElement);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        activates()[0]!.dispatchEvent(
          new MouseEvent("dblclick", { bubbles: true })
        );
        await fixture.whenStable();
        rowClassName.mockClear();
        name.mockClear();
        const field = editor() as HTMLInputElement;
        field.value = "Grace";
        field.dispatchEvent(new Event("input"));
        await fixture.whenStable();
        expect(field.value).toBe("Grace");
        expect(rowClassName).not.toHaveBeenCalled();
        expect(name).not.toHaveBeenCalled();
      }
    );

    it.each(["", "Legacy"])(
      "says what a select's cell holds when it is none of the choices: %j",
      async (team) => {
        const onCellEdit = vi.fn();
        const fixture = TestBed.createComponent(AdaptDataTable);
        const row = { ...ROW, team };
        fixture.componentRef.setInput("data", [row]);
        fixture.componentRef.setInput(
          "columns",
          COLUMNS.filter((column) => column.key === "team")
        );
        fixture.componentRef.setInput("rowKey", (shift: Shift) => shift.id);
        fixture.componentRef.setInput("features", [editing(onCellEdit)]);
        document.body.append(fixture.nativeElement as HTMLElement);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        activates()[0]!.dispatchEvent(
          new MouseEvent("dblclick", { bubbles: true })
        );
        await fixture.whenStable();
        const select = editor();
        // A library's own select says it itself.
        if (!(select instanceof HTMLSelectElement)) return;
        expect(select.value).toBe(team);
        expect(select.selectedOptions[0]?.textContent.trim()).toBe(team);
        select.value = "core";
        select.dispatchEvent(new Event("change"));
        await fixture.whenStable();
        expect([...select.options].map((option) => option.value)).toEqual([
          "core",
          "web",
        ]);
        expect(select.value).toBe("core");
        select.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
        );
        await fixture.whenStable();
        expect(onCellEdit).toHaveBeenCalledExactlyOnceWith(row, "team", "core");
      }
    );

    describe("a column's own editor", () => {
      @Component({
        template: `
          <button
            type="button"
            data-swatch
            [attr.aria-label]="label()"
            [attr.aria-invalid]="error() ? true : null"
            (keydown)="onKeyDown()($event)"
            (click)="pick()"
          >
            {{ draft() }}
          </button>
        `,
      })
      class Swatch {
        readonly draft = input.required<string>();
        readonly label = input.required<string>();
        readonly error = input<string>();
        readonly ctrl = input.required<CustomCellEditorCtrl>();
        readonly onKeyDown =
          input.required<CustomCellEditorCtrl["onKeyDown"]>();
        private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

        constructor() {
          afterNextRender(() => {
            this.ctrl().focusRef(
              this.host.nativeElement.querySelector("button")
            );
          });
        }

        protected pick(): void {
          this.ctrl().setDraft("Teal");
          this.ctrl().commit();
        }
      }

      const CUSTOM: ColumnDef<Shift>[] = [
        {
          key: "name",
          accessor: (row) => row.name,
          editable: true,
          editor: { type: "custom", render: () => Swatch },
          validate: (value) => (value === "Teal" ? undefined : "Teal only"),
        },
      ];
      const swatch = () =>
        document.querySelector<HTMLButtonElement>("[data-swatch]");

      async function mountCustom(
        features: readonly AdaptTableFeature[],
        columns: readonly ColumnDef<Shift>[] = CUSTOM
      ) {
        const fixture = TestBed.createComponent(AdaptDataTable);
        fixture.componentRef.setInput("data", [ROW]);
        fixture.componentRef.setInput("columns", columns);
        fixture.componentRef.setInput("rowKey", (row: Shift) => row.id);
        fixture.componentRef.setInput("features", features);
        document.body.append(fixture.nativeElement as HTMLElement);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        return () => fixture.whenStable();
      }

      it("opens in the cell, takes the focus, and commits what it picks", async () => {
        const onCellEdit = vi.fn();
        const settle = await mountCustom([editing(onCellEdit)]);
        activates()[0]!.dispatchEvent(
          new MouseEvent("dblclick", { bubbles: true })
        );
        await settle();
        expect(editor()).toBeNull();
        expect(swatch()!.textContent.trim()).toBe("Ada");
        expect(swatch()!.getAttribute("aria-label")).toBeTruthy();
        expect(document.activeElement).toBe(swatch());

        const opened = swatch();
        opened!.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
        );
        await settle();
        expect(swatch()).toBe(opened);
        expect(opened!.getAttribute("aria-invalid")).toBe("true");
        expect(part("edit-cell-error")?.textContent.trim()).toBe("Teal only");
        expect(onCellEdit).not.toHaveBeenCalled();

        opened!.click();
        await settle();
        expect(onCellEdit).toHaveBeenCalledExactlyOnceWith(ROW, "name", "Teal");
        expect(swatch()).toBeNull();
        expect(document.activeElement).toBe(activates()[0]);
      });

      it("fills a row's form and saves the row it commits", async () => {
        const onRowEdit = vi.fn();
        const settle = await mountCustom([kit.features.rowEditing(onRowEdit)]);
        part("row-edit-begin")!.click();
        await settle();
        expect(document.activeElement).toBe(swatch());
        swatch()!.click();
        await settle();
        expect(onRowEdit).toHaveBeenCalledExactlyOnceWith(ROW, {
          name: "Teal",
        });
        expect(swatch()).toBeNull();
      });

      it("holds a batch's draft, and its cancel drops the row's", async () => {
        const drafts: CustomCellEditorCtrl[] = [];
        const settle = await mountCustom(
          [kit.features.batchEditing(vi.fn())],
          [
            {
              ...CUSTOM[0]!,
              editor: {
                type: "custom",
                render: (ctrl: CustomCellEditorCtrl) => {
                  drafts.push(ctrl);
                  return Swatch;
                },
              },
            },
          ]
        );
        swatch()!.click();
        await settle();
        expect(swatch()!.textContent.trim()).toBe("Teal");
        expect(part("batch-edit-bar")).not.toBeNull();
        drafts.at(-1)!.cancel();
        await settle();
        expect(swatch()!.textContent.trim()).toBe("Ada");
        expect(part("batch-edit-bar")).toBeNull();
      });

      it("draws a template handed the editor's controls", async () => {
        @Component({
          imports: [AdaptDataTable],
          template: `
            <ng-template #own let-ctrl let-draft="draft">
              <input
                data-own
                [value]="draft"
                (input)="ctrl.setDraft($any($event.target).value)"
                (keydown)="ctrl.onKeyDown($event)"
              />
            </ng-template>
            <adapt-data-table
              [data]="[row]"
              [columns]="columns()"
              [rowKey]="rowKey"
              [features]="features"
            />
          `,
        })
        class TemplateHost {
          readonly own = viewChild.required<TemplateRef<unknown>>("own");
          readonly edited = vi.fn();
          readonly row = ROW;
          readonly rowKey = (row: Shift) => row.id;
          readonly features = [editing(this.edited)];
          readonly columns = computed((): ColumnDef<Shift>[] => [
            {
              key: "name",
              accessor: (row) => row.name,
              editable: true,
              editor: { type: "custom", render: () => this.own() },
            },
          ]);
        }
        const fixture = TestBed.createComponent(TemplateHost);
        document.body.append(fixture.nativeElement as HTMLElement);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        activates()[0]!.dispatchEvent(
          new MouseEvent("dblclick", { bubbles: true })
        );
        await fixture.whenStable();
        const field = document.querySelector<HTMLInputElement>("[data-own]")!;
        expect(field.value).toBe("Ada");
        field.value = "Grace";
        field.dispatchEvent(new Event("input"));
        await fixture.whenStable();
        expect(document.querySelector("[data-own]")).toBe(field);
        field.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
        );
        await fixture.whenStable();
        expect(fixture.componentInstance.edited).toHaveBeenCalledWith(
          ROW,
          "name",
          "Grace"
        );
      });
    });

    // Only a kit that ships the native editor runs its validation tests;
    // a kit with its own editor proves its validation in its own tests.
    if (kit.components?.AdaptNativeCellEditor) {
      describe("AdaptNativeCellEditor validation attributes", () => {
        const AdaptNativeCellEditor = kitComponent(
          kit,
          "AdaptNativeCellEditor"
        );
        const choices = [
          { value: "core", label: "Core" },
          { value: "web", label: "Web" },
        ];
        const kinds: LabeledEditableCellEditorCtrl["editor"][] = [
          "text",
          "number",
          "date",
          "boolean",
          { type: "select", options: choices },
          { type: "multi-select", options: choices },
        ];

        it.each(kinds)(
          "reflects and clears busy and conflict state for %j",
          async (kind) => {
            const fixture = TestBed.createComponent(AdaptNativeCellEditor);
            const props: LabeledEditableCellEditorCtrl = {
              editor: kind,
              draft: "",
              setDraft: vi.fn(),
              onEditorKeyDown: vi.fn(),
              commitOnBlur: vi.fn(),
              selectOptions: choices,
              label: "Edit team",
              error: "Value changed",
              errorId: "team-error",
              validating: true,
              conflict: true,
              focusRef: vi.fn(),
            };
            fixture.componentRef.setInput("props", props);
            document.body.append(fixture.nativeElement as HTMLElement);
            fixture.autoDetectChanges();
            await fixture.whenStable();
            const field = editor();
            expect(field).not.toBeNull();
            expect(field!.getAttribute("aria-busy")).toBe("true");
            expect(field!.getAttribute("data-conflict")).toBe("");
            expect(field!.getAttribute("aria-invalid")).toBe("true");
            expect(field!.getAttribute("aria-describedby")).toBe("team-error");

            fixture.componentRef.setInput("props", {
              ...props,
              error: undefined,
              validating: false,
              conflict: false,
            });
            await fixture.whenStable();
            expect(field!.hasAttribute("aria-busy")).toBe(false);
            expect(field!.hasAttribute("data-conflict")).toBe(false);
            expect(field!.hasAttribute("aria-invalid")).toBe(false);
            expect(field!.hasAttribute("aria-describedby")).toBe(false);
          }
        );
      });
    }
  });
}
