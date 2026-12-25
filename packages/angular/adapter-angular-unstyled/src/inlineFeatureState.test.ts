/**
 * Features a host makes again, with new callbacks and options, keep what the
 * reader has open, and the callbacks declared last are the ones called.
 */
import type { AdaptTableFeature } from "@adapttable/angular";
import { batchEditing } from "@adapttable/angular-unstyled/batch-editing";
import {
  editHistory,
  editing,
  rowEditing,
  undoRedoButtons,
} from "@adapttable/angular-unstyled/editing";
import { grouping } from "@adapttable/angular-unstyled/grouping";
import { nestedTable } from "@adapttable/angular-unstyled/nested-table";
import { print } from "@adapttable/angular-unstyled/print";
import { rowPinning } from "@adapttable/angular-unstyled/row-pinning";
import { rowReorder } from "@adapttable/angular-unstyled/row-reorder";
import { tree } from "@adapttable/angular-unstyled/tree";
import { Component, computed, input, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, expect, it } from "vitest";

import { deriveRuntimeOperations } from "../../angular/test/kit/core";
import { AdaptDataTable } from "./dataTable";

interface Person {
  id: string;
  name: string;
  team: string;
  reports?: Person[];
}

const ROWS: readonly Person[] = ["a", "b", "c"].map((id) => ({
  id,
  name: `Name ${id}`,
  team: id === "c" ? "x" : "y",
  reports: [{ id: `${id}1`, name: `Report ${id}`, team: "z" }],
}));

/** Which declaration each host callback came from, in call order. */
let called: string[] = [];
const report = (name: string, version: number) => () => {
  called.push(`${name} ${String(version)}`);
};

@Component({
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="rows"
      [columns]="columns"
      [rowKey]="rowKey"
      [urlSync]="false"
      [forceMobile]="false"
      [features]="features()"
    />
  `,
})
class Host {
  readonly make =
    input.required<(version: number) => readonly AdaptTableFeature[]>();
  readonly version = signal(1);
  readonly rows = ROWS;
  readonly rowKey = (row: Person) => row.id;
  readonly columns = [
    {
      key: "name",
      header: "Name",
      editable: true,
      accessor: (row: Person) => row.name,
    },
    { key: "team", header: "Team", accessor: (row: Person) => row.team },
  ];
  readonly features = computed(() => this.make()(this.version()));
}

afterEach(() => {
  document.body.replaceChildren();
  called = [];
});

const part = <T extends HTMLElement>(name: string): T => {
  const element = document.querySelector<T>(`[data-adapttable-part="${name}"]`);
  if (!element) throw new Error(`no ${name}`);
  return element;
};
const rowIds = () =>
  [...document.querySelectorAll<HTMLElement>("tr[data-row-id]")].map(
    (row) => row.dataset.rowId
  );
const press = (element: HTMLElement, key: string) =>
  element.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })
  );

async function mount(make: (version: number) => readonly AdaptTableFeature[]) {
  const fixture = TestBed.createComponent(Host);
  fixture.componentRef.setInput("make", make);
  document.body.append(fixture.nativeElement as HTMLElement);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const settle = () => fixture.whenStable();
  return {
    settle,
    remake: async () => {
      fixture.componentInstance.version.update((version) => version + 1);
      await settle();
    },
    type: async (text: string) => {
      part("edit-cell-activate").dispatchEvent(
        new MouseEvent("dblclick", { bubbles: true })
      );
      await settle();
      const editor = part<HTMLInputElement>("edit-cell-editor");
      editor.value = text;
      editor.dispatchEvent(new Event("input", { bubbles: true }));
      await settle();
    },
  };
}

it("keeps an open cell draft and saves it through the handler declared last", async () => {
  const { remake, settle, type } = await mount((version) => [
    editing<Person>(report("save", version), {
      onEditCommit: report("commit", version),
    }),
  ]);
  await type("Draft");
  await remake();
  const editor = part<HTMLInputElement>("edit-cell-editor");
  expect(editor.value).toBe("Draft");
  press(editor, "Enter");
  await settle();
  expect(new Set(called)).toEqual(new Set(["save 2", "commit 2"]));
});

it("keeps an open row edit", async () => {
  const { remake, settle } = await mount((version) => [
    // Written inline, so the record is another object each time.
    rowEditing<Person>(report("save", version), {
      rowEditIcons: { begin: false },
    }),
  ]);
  document
    .querySelector<HTMLElement>(
      '[data-row-id="a"] [data-adapttable-part^="row-edit"]'
    )!
    .click();
  await settle();
  expect(document.querySelectorAll("tbody input")).toHaveLength(1);
  await remake();
  expect(document.querySelectorAll("tbody input")).toHaveLength(1);
});

it("keeps the edits waiting in a batch", async () => {
  const { remake, settle } = await mount((version) => [
    batchEditing<Person>(report("save", version)),
  ]);
  const field = part<HTMLInputElement>("edit-cell-editor");
  field.value = "Draft";
  field.dispatchEvent(new Event("input", { bubbles: true }));
  await settle();
  const waiting = part("batch-edit-count").textContent;
  await remake();
  expect(part("batch-edit-count").textContent).toBe(waiting);
  expect(part<HTMLInputElement>("edit-cell-editor").value).toBe("Draft");
  part("batch-edit-save").click();
  await settle();
  expect(called).toEqual(["save 2"]);
});

it("keeps the undo history and undoes through the handler declared last", async () => {
  const { remake, settle, type } = await mount((version) => [
    editing<Person>(report("save", version)),
    editHistory(),
    undoRedoButtons(),
  ]);
  await type("Draft");
  press(part("edit-cell-editor"), "Enter");
  await settle();
  await remake();
  const undo = [...document.querySelectorAll("button")].find((button) =>
    /undo/i.test(button.getAttribute("aria-label") ?? button.textContent)
  )!;
  expect(undo.disabled).toBe(false);
  called = [];
  undo.click();
  await settle();
  expect(called).toEqual(["save 2"]);
});

it("keeps the open branches of a tree", async () => {
  const { remake, settle } = await mount(() => [
    tree<Person>({ getChildren: (row) => row.reports }),
  ]);
  part("tree-toggle").click();
  await settle();
  expect(rowIds()).toEqual(["a", "a1", "b", "c"]);
  await remake();
  expect(rowIds()).toEqual(["a", "a1", "b", "c"]);
});

it("draws the branches the reader declared last gives", async () => {
  const { remake, settle } = await mount((version) => [
    tree<Person>({
      getChildren: (row) => (version === 1 ? row.reports : undefined),
    }),
  ]);
  part("tree-toggle").click();
  await settle();
  await remake();
  expect(rowIds()).toEqual(["a", "b", "c"]);
});

it("keeps closed groups closed and follows new grouping options", async () => {
  const { remake, settle } = await mount((version) => [
    grouping<Person>(["team"], {
      groupFilter: () => true,
      groupFooters: version > 1,
    }),
  ]);
  expect(rowIds()).toEqual(["a", "b", "c"]);
  part("group-toggle").click();
  await settle();
  expect(rowIds()).toEqual(["c"]);
  await remake();
  expect(rowIds()).toEqual(["c"]);
  expect(part("group-footer-row")).toBeDefined();
});

it("follows a signal the group totals and the group filter read", async () => {
  const currency = signal("USD");
  const least = signal(1);
  const { settle } = await mount(() => [
    grouping<Person>(["team"], {
      groupAggregates: (rows) => ({
        team: `${String(rows.length)} ${currency()}`,
      }),
      groupFilter: (group) => group.leafRows.length >= least(),
    }),
  ]);
  const body = () => document.querySelector("tbody")?.textContent;
  expect(body()).toContain("2 USD");
  currency.set("EUR");
  await settle();
  expect(body()).toContain("2 EUR");
  expect(body()).not.toContain("USD");
  least.set(2);
  await settle();
  expect(rowIds()).toEqual(["a", "b"]);
});

it("asks a group filter declared anew over the same rows", async () => {
  const { remake } = await mount((version) => [
    grouping<Person>(["team"], {
      groupFilter: (group) =>
        version === 1 || group.leafRows.some((row) => row.id === "c"),
    }),
  ]);
  expect(rowIds()).toEqual(["a", "b", "c"]);
  await remake();
  expect(rowIds()).toEqual(["c"]);
});

it("closes a branch that failed to load, with the open ids given anew", async () => {
  const openIds = signal<readonly string[]>([]);
  const failures: ((reason: Error) => void)[] = [];
  const { settle } = await mount(() => [
    tree<Person>({
      getChildren: () => undefined,
      hasChildren: () => true,
      expandedIds: openIds(),
      onExpandedIdsChange: (ids) => {
        openIds.set(ids);
      },
      onLoadChildren: () =>
        new Promise<void>((_resolve, reject) => {
          failures.push(reject);
        }),
    }),
  ]);
  const expanded = () => part("tree-toggle").getAttribute("aria-expanded");
  part("tree-toggle").click();
  await settle();
  expect(openIds()).toEqual(["a"]);
  expect(expanded()).toBe("true");
  failures[0]!(new Error("offline"));
  await expect.poll(openIds).toEqual([]);
  await settle();
  expect(expanded()).toBe("false");
});

it("keeps an open cell draft while the host closes another group", async () => {
  const closed = signal<readonly string[]>([]);
  const { settle, type } = await mount(() => [
    editing<Person>(() => undefined),
    grouping<Person>(["team"], {
      collapsedGroupIds: closed(),
      onCollapsedGroupIdsChange: (ids) => {
        closed.set(ids);
      },
    }),
  ]);
  await type("Draft");
  const toggles = document.querySelectorAll<HTMLElement>(
    '[data-adapttable-part="group-toggle"]'
  );
  toggles[1]!.click();
  await settle();
  expect(closed()).toHaveLength(1);
  expect(rowIds()).toEqual(["a", "b"]);
  expect(part<HTMLInputElement>("edit-cell-editor").value).toBe("Draft");
});

it("keeps a lifted row and moves it through the handler declared last", async () => {
  const { remake, settle } = await mount((version) => [
    rowReorder<Person>(report("move", version)),
  ]);
  press(part("row-reorder-handle"), " ");
  await settle();
  await remake();
  expect(document.querySelector("[data-dragging]")).not.toBeNull();
  press(part("row-reorder-handle"), "ArrowDown");
  await settle();
  press(part("row-reorder-handle"), " ");
  await settle();
  expect(called).toEqual(["move 2"]);
});

it("keeps an open nested panel, and a panel the reader closed closed", async () => {
  const { remake, settle } = await mount(() => [
    nestedTable<Person>(() => undefined, { defaultExpandedRowIds: ["a"] }),
  ]);
  const toggles = () => [
    ...document.querySelectorAll<HTMLElement>(
      "tr[data-row-id] [aria-expanded]"
    ),
  ];
  const open = () =>
    toggles().map((toggle) => toggle.getAttribute("aria-expanded"));
  expect(open()).toEqual(["true", "false", "false"]);
  toggles()[0]!.click();
  toggles()[1]!.click();
  await settle();
  expect(open()).toEqual(["false", "true", "false"]);
  await remake();
  expect(open()).toEqual(["false", "true", "false"]);
});

it("keeps a pinned row and reports through the handler declared last", async () => {
  const { remake, settle } = await mount((version) => [
    rowPinning({ onPinnedRowIdsChange: report("pin", version) }),
  ]);
  const pinTop = (id: string) =>
    [
      ...document.querySelectorAll<HTMLElement>(
        `tr[data-row-id="${id}"] [data-adapttable-part="action-button"]`
      ),
    ]
      .find((button) => button.getAttribute("aria-label") === "Pin to top")!
      .click();
  pinTop("c");
  await settle();
  expect(rowIds()).toEqual(["c", "a", "b"]);
  await remake();
  expect(rowIds()).toEqual(["c", "a", "b"]);
  pinTop("b");
  await settle();
  expect(called).toEqual(["pin 1", "pin 2"]);
});

it("tells a feature that printing was added to the table", async () => {
  let canPrint: () => boolean = () => false;
  const reader: AdaptTableFeature = {
    id: "reader",
    mount: (context) => {
      canPrint = () =>
        deriveRuntimeOperations(context.runtime.view()).print === true;
    },
  };
  const { remake } = await mount((version) => [
    reader,
    ...(version > 1 ? [print(() => undefined, { button: true })] : []),
  ]);
  expect(canPrint()).toBe(false);
  await remake();
  expect(canPrint()).toBe(true);
});
