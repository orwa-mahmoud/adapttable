/**
 * Where the rows are drawn in another order than they are held (groups, a
 * tree, pinned rows), a cell command acts on the row the reader sees.
 */
import type { AdaptTableFeature, ColumnDef } from "@adapttable/angular";
import { cellNavigation } from "@adapttable/angular-unstyled/cell-navigation";
import { contextMenu } from "@adapttable/angular-unstyled/context-menu";
import { editing } from "@adapttable/angular-unstyled/editing";
import { exportCsv } from "@adapttable/angular-unstyled/export";
import { findInTable } from "@adapttable/angular-unstyled/find-in-table";
import { grouping } from "@adapttable/angular-unstyled/grouping";
import { rowPinning } from "@adapttable/angular-unstyled/row-pinning";
import { selectionStats } from "@adapttable/angular-unstyled/selection-stats";
import { statusBar } from "@adapttable/angular-unstyled/status-bar";
import { tree } from "@adapttable/angular-unstyled/tree";
import { Component, input } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdaptDataTable } from "./dataTable";

interface Task {
  id: string;
  name: string;
  amount: number;
  team: string;
  children?: readonly Task[];
}

const CAT: Task = { id: "c", name: "Cat", amount: 4, team: "Core" };
const FLAT: readonly Task[] = [
  { id: "a", name: "Ann", amount: 1, team: "Core" },
  { id: "b", name: "Bob", amount: 2, team: "Platform" },
  CAT,
];
const NESTED: readonly Task[] = [{ ...FLAT[0]!, children: [CAT] }, FLAT[1]!];

const COLUMNS: ColumnDef<Task>[] = [
  { key: "name", header: "Name", editable: true, accessor: (row) => row.name },
  { key: "amount", header: "Amount", accessor: (row) => row.amount },
];

@Component({
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="data()"
      [columns]="columns"
      [rowKey]="rowKey"
      [urlSync]="false"
      [forceMobile]="false"
      [features]="features()"
    />
  `,
})
class Host {
  readonly data = input<readonly Task[]>(FLAT);
  readonly features = input.required<readonly AdaptTableFeature[]>();
  readonly columns = COLUMNS;
  readonly rowKey = (row: Task) => row.id;
}

/** The shapes in which c is drawn right after a, and b after both. */
const SHAPES = [
  { shape: "grouped", data: FLAT, feature: () => grouping("team") },
  {
    shape: "tree",
    data: NESTED,
    feature: () =>
      tree<Task>({
        getChildren: (row) => row.children,
        expandedIds: ["a"],
      }),
  },
] as const;

const cell = (rowId: string, key = "name") =>
  document.querySelector<HTMLElement>(
    `tr[data-row-id="${rowId}"] [data-adapttable-part="cell"][data-column-key="${key}"]`
  )!;
const drawnRows = () =>
  [...document.querySelectorAll<HTMLElement>("tr[data-row-id]")].map(
    (row) => row.dataset.rowId
  );
const press = (key: string, options: KeyboardEventInit = {}) =>
  document.activeElement!.dispatchEvent(
    new KeyboardEvent("keydown", {
      key,
      bubbles: true,
      cancelable: true,
      ...options,
    })
  );
const editedRow = () =>
  document
    .querySelector('[data-adapttable-part="edit-cell-editor"]')
    ?.closest<HTMLElement>("tr")?.dataset.rowId;

async function mount(
  features: readonly AdaptTableFeature[],
  data: readonly Task[] = FLAT
) {
  const fixture = TestBed.createComponent(Host);
  fixture.componentRef.setInput("data", data);
  fixture.componentRef.setInput("features", features);
  document.body.append(fixture.nativeElement as HTMLElement);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return () => fixture.whenStable();
}

function stubClipboard(clipboard: Partial<Clipboard>): void {
  vi.stubGlobal("navigator", { ...navigator, clipboard });
}

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe.each(SHAPES)("the cells of a $shape table", (shape) => {
  it("opens the editor of the row the focus is on", async () => {
    const settle = await mount(
      [shape.feature(), cellNavigation(), editing<Task>(vi.fn())],
      shape.data
    );
    expect(drawnRows()).toEqual(["a", "c", "b"]);
    cell("a").focus();
    press("ArrowDown");
    await settle();
    expect(document.activeElement).toBe(cell("c"));
    press("Enter");
    await settle();
    expect(editedRow()).toBe("c");
  });

  it("pastes into the row the focus is on", async () => {
    const saved = vi.fn();
    stubClipboard({ readText: vi.fn().mockResolvedValue("Dan") });
    const settle = await mount(
      [shape.feature(), cellNavigation(), editing<Task>(saved)],
      shape.data
    );
    cell("c").focus();
    press("v", { ctrlKey: true });
    await settle();
    expect(saved).toHaveBeenCalledExactlyOnceWith(CAT, "name", "Dan");
  });

  it("fills the row the pointer is released on", async () => {
    const saved = vi.fn();
    const settle = await mount(
      [shape.feature(), cellNavigation(), editing<Task>(saved)],
      shape.data
    );
    cell("a").dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    window.dispatchEvent(new MouseEvent("mouseup"));
    await settle();
    document
      .querySelector('[data-adapttable-part="fill-handle"]')!
      .dispatchEvent(
        new MouseEvent("mousedown", { bubbles: true, cancelable: true })
      );
    cell("c").dispatchEvent(new MouseEvent("mouseenter"));
    window.dispatchEvent(new MouseEvent("mouseup"));
    await settle();
    expect(saved).toHaveBeenCalledExactlyOnceWith(CAT, "name", "Ann");
  });

  it("copies the rows inside the selection", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard({ writeText });
    const settle = await mount([shape.feature(), cellNavigation()], shape.data);
    cell("a").focus();
    press("ArrowDown", { shiftKey: true });
    await settle();
    press("c", { ctrlKey: true });
    await settle();
    expect(writeText).toHaveBeenCalledExactlyOnceWith("Ann\nCat");
  });

  it("edits the rows one after another with Tab", async () => {
    const settle = await mount(
      [shape.feature(), cellNavigation(), editing<Task>(vi.fn())],
      shape.data
    );
    cell("a").focus();
    press("Enter");
    await settle();
    expect(editedRow()).toBe("a");
    press("Tab");
    await settle();
    expect(editedRow()).toBe("c");
  });

  it.each([true, false])(
    "marks what find found in its own row, with cell navigation %s",
    async (navigable) => {
      const settle = await mount(
        [
          shape.feature(),
          findInTable({ button: true }),
          ...(navigable ? [cellNavigation()] : []),
        ],
        shape.data
      );
      document
        .querySelector<HTMLElement>('[data-adapttable-part="find-button"]')!
        .click();
      await settle();
      const box = document.querySelector<HTMLInputElement>(
        '[data-adapttable-part="find-input"]'
      )!;
      box.value = "Cat";
      box.dispatchEvent(new Event("input", { bubbles: true }));
      await vi.waitFor(() =>
        expect(
          [...document.querySelectorAll<HTMLElement>("[data-cell-match]")].map(
            (mark) => mark.closest("tr")?.dataset.rowId
          )
        ).toEqual(["c"])
      );
    }
  );

  it("totals and exports the rows inside the selection", async () => {
    const request = vi.fn<(info: { readonly rows: readonly Task[] }) => void>();
    const settle = await mount(
      [
        shape.feature(),
        cellNavigation(),
        statusBar(),
        selectionStats(),
        exportCsv<Task>({ scope: "range", request }),
      ],
      shape.data
    );
    cell("a", "amount").focus();
    press("ArrowDown", { shiftKey: true });
    await settle();
    expect(
      document.querySelector('[data-adapttable-part="status-bar"]')!.textContent
    ).toMatch(/Sum\D*5\D/);
    document
      .querySelector<HTMLElement>('[data-adapttable-part="export-csv-button"]')!
      .click();
    await settle();
    expect(request.mock.lastCall![0].rows.map((row) => row.id)).toEqual([
      "a",
      "c",
    ]);
  });

  it("opens the menu of the row under the pointer", async () => {
    const opened = vi.fn();
    const settle = await mount(
      [
        shape.feature(),
        contextMenu<Task>({
          items: (target) => [
            {
              key: "open",
              label: "Open",
              onSelect: () => {
                opened(target.kind === "header" ? undefined : target.row.id);
              },
            },
          ],
        }),
      ],
      shape.data
    );
    cell("c").dispatchEvent(
      new MouseEvent("contextmenu", { bubbles: true, cancelable: true })
    );
    await settle();
    [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')]
      .find((entry) => entry.textContent.includes("Open"))!
      .click();
    expect(opened).toHaveBeenCalledExactlyOnceWith("c");
  });

  it("ends at the last row drawn", async () => {
    const settle = await mount([shape.feature(), cellNavigation()], shape.data);
    cell("a").focus();
    press("End", { ctrlKey: true });
    await settle();
    expect(document.activeElement).toBe(cell("b", "amount"));
  });
});

it("ends at the last row drawn while a group is closed", async () => {
  const settle = await mount([grouping("team"), cellNavigation()]);
  document
    .querySelector<HTMLElement>('[data-adapttable-part="group-toggle"]')!
    .click();
  await settle();
  const [first] = drawnRows();
  cell(first!).focus();
  press("End", { ctrlKey: true });
  await settle();
  expect(document.activeElement).toBe(cell(drawnRows().at(-1)!, "amount"));
});

it("walks and edits pinned rows in the order they are drawn", async () => {
  const settle = await mount([
    rowPinning({ pinnedRowIds: { top: ["c"], bottom: ["a"] } }),
    cellNavigation(),
    editing<Task>(vi.fn()),
  ]);
  expect(drawnRows()).toEqual(["c", "b", "a"]);
  cell("c").focus();
  press("ArrowDown");
  await settle();
  expect(document.activeElement).toBe(cell("b"));
  press("Enter");
  await settle();
  expect(editedRow()).toBe("b");
});
