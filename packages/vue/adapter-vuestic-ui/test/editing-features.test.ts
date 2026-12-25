import type {
  ColumnDef,
  ComposedFeature,
  CustomCellEditorCtrl,
} from "@adapttable/vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, shallowRef } from "vue";

import { DataTable } from "../src";
import { cards } from "../src/cards";
import {
  batchEditing,
  dirtyIndicators,
  editHistory,
  editing,
  rowEditing,
  undoRedoButtons,
} from "../src/editing";
import { optionText, pickOption } from "./mount";

interface Row {
  id: string;
  name: string;
  active: boolean;
  tags: string[];
}
const rows: readonly Row[] = [
  { id: "a", name: "Ada", active: true, tags: ["a"] },
];
const stops: (() => void)[] = [];
const part = (name: string) => `[data-adapttable-part="${name}"]`;
const settle = async () => {
  await nextTick();
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 25));
  await nextTick();
};
afterEach(async () => {
  for (const stop of stops.splice(0)) stop();
  await settle();
});
function table(
  features: readonly ComposedFeature<Row>[],
  columns: readonly ColumnDef<Row>[] = [{ key: "name", editable: true }],
  mobile = false
) {
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp({
    render: () =>
      h(DataTable<Row>, {
        data: rows,
        columns,
        rowKey: (row) => row.id,
        urlSync: false,
        forceMobile: mobile,
        searchable: false,
        features: [cards(), features],
        dir: "rtl",
      }),
  });
  app.mount(root);
  stops.push(() => {
    app.unmount();
    root.remove();
  });
  return root;
}
function target<T extends HTMLElement = HTMLElement>(
  root: ParentNode,
  selector: string
): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}
const legacyKeyCodes: Record<string, number> = {
  Enter: 13,
  Escape: 27,
  ArrowUp: 38,
  ArrowDown: 40,
};
function key(element: HTMLElement, value: string) {
  element.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: value,
      // Vuestic UI's select reads the legacy key code.
      keyCode: legacyKeyCodes[value],
      which: legacyKeyCodes[value],
      bubbles: true,
      cancelable: true,
    })
  );
}
async function activate(root: HTMLElement) {
  await settle();
  const button = target(root, part("edit-cell-activate"));
  button.focus();
  key(button, "F2");
  await settle();
  // The focused field: a native input, or a Vuestic UI select's combobox.
  return target<HTMLInputElement | HTMLButtonElement>(
    root,
    [
      `${part("edit-cell-editor")} input`,
      `input${part("edit-cell-editor")}`,
      `${part("edit-cell-editor")}[role="combobox"]`,
      `${part("edit-cell-editor")} [role="combobox"]`,
    ].join(", ")
  );
}
/** Opens a date editor and waits for the kit's picker in it. */
async function activateDate(root: HTMLElement) {
  await activate(root);
  return vi.waitFor(() =>
    target<HTMLInputElement>(root, ".va-date-input input")
  );
}
async function input(element: HTMLInputElement, value: string) {
  element.value = value;
  element.dispatchEvent(new Event("input", { bubbles: true }));
  await settle();
}

describe("Vuestic UI editing feature", () => {
  it.each([false, true])(
    "focuses, cancels and commits genuine editors in mobile=%s",
    async (mobile) => {
      const save = vi.fn();
      const root = table([editing<Row>(save)], undefined, mobile);
      let editor = await activate(root);
      expect(document.activeElement).toBe(editor);
      await input(editor as HTMLInputElement, "Draft");
      key(editor, "Escape");
      await settle();
      expect(save).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(
        target(root, part("edit-cell-activate"))
      );
      editor = await activate(root);
      await input(editor as HTMLInputElement, "Accepted");
      key(editor, "Enter");
      await settle();
      expect(save).toHaveBeenCalledExactlyOnceWith(rows[0], "name", "Accepted");
      expect(rows[0]?.name).toBe("Ada");
    }
  );
  it.each([
    ["text", "text"],
    ["number", "number"],
    ["datetime", "datetime-local"],
    ["time", "time"],
  ] as const)("uses the binding's %s input type", async (editor, type) => {
    const root = table(
      [editing<Row>(vi.fn())],
      [{ key: "name", editable: true, editor }]
    );
    expect((await activate(root)).getAttribute("type")).toBe(type);
  });
  it("edits a calendar day in Vuestic UI's date input", async () => {
    const root = table(
      [editing<Row>(vi.fn())],
      [{ key: "name", editable: true, editor: "date" }]
    );
    const editor = await activateDate(root);
    expect(editor.closest(".va-date-input")).not.toBeNull();
    expect(editor.getAttribute("type")).not.toBe("date");
  });
  it("keeps validation on the native input and preserves a rejected save for rollback", async () => {
    const save = vi.fn();
    const root = table(
      [editing<Row>(save)],
      [
        {
          key: "name",
          editable: true,
          validate: (value) =>
            value === "bad" ? "Use another name" : undefined,
        },
      ]
    );
    const editor = (await activate(root)) as HTMLInputElement;
    await input(editor, "bad");
    key(editor, "Enter");
    await settle();
    expect(editor.getAttribute("aria-invalid")).toBe("true");
    expect(editor.getAttribute("aria-describedby")).toBe(
      target(root, part("edit-cell-error")).id
    );
    expect(save).not.toHaveBeenCalled();
    await input(editor, "Good");
    key(editor, "Enter");
    await settle();
    expect(save).toHaveBeenCalledTimes(1);
    const rollback = vi.fn();
    const failed = table([
      editing<Row>(() => Promise.reject(new Error("offline")), {
        formatEditError: () => "Offline",
        onEditRollback: rollback,
      }),
    ]);
    const rejected = (await activate(failed)) as HTMLInputElement;
    await input(rejected, "Draft");
    key(rejected, "Enter");
    await settle();
    expect(target(failed, part("edit-cell-save-error")).textContent).toContain(
      "Offline"
    );
    const button = target(failed, part("edit-cell-rollback"));
    button.dispatchEvent(
      new MouseEvent("mousedown", { bubbles: true, cancelable: true })
    );
    button.click();
    await settle();
    expect(rollback).toHaveBeenCalledTimes(1);
  });
  it("leaves nested Select Escape to Vuestic UI and restores the activation target on the next Escape", async () => {
    const save = vi.fn();
    const root = table(
      [editing<Row>(save)],
      [
        {
          key: "name",
          editable: true,
          editor: { type: "select", options: ["Ada", "Grace"] },
        },
      ]
    );
    const editor = await activate(root);
    expect(editor.getAttribute("role")).toBe("combobox");
    expect(document.activeElement).toBe(editor);
    key(editor, "ArrowDown");
    await settle();
    const popup = target(document, '[role="listbox"]');
    // Outside the table, so neither its scroll box nor a pinned cell clips it.
    expect(root.contains(popup)).toBe(false);
    key(editor, "Escape");
    await settle();
    expect(editor.getAttribute("aria-expanded")).not.toBe("true");
    expect(editor.isConnected).toBe(true);
    expect(save).not.toHaveBeenCalled();
    key(editor, "Escape");
    await settle();
    expect(root.querySelector(part("edit-cell-editor"))).toBeNull();
    expect(document.activeElement).toBe(
      target(root, part("edit-cell-activate"))
    );
    expect(save).not.toHaveBeenCalled();
  });
  it("selects an option without committing until the closed editor receives Enter", async () => {
    const save = vi.fn();
    const root = table(
      [editing<Row>(save)],
      [
        {
          key: "name",
          editable: true,
          editor: { type: "select", options: ["Ada", "Grace"] },
        },
      ]
    );
    const editor = await activate(root);
    key(editor, "ArrowDown");
    await settle();
    const option = Array.from(
      document.querySelectorAll<HTMLElement>(".va-select-option")
    ).find((node) => optionText(node) === "Grace");
    if (!option) throw new Error("Missing option Grace");
    pickOption(option);
    await settle();
    expect(save).not.toHaveBeenCalled();
    expect(editor.getAttribute("aria-expanded")).not.toBe("true");
    key(editor, "Enter");
    await settle();
    expect(save).toHaveBeenCalledExactlyOnceWith(rows[0], "name", "Grace");
  });
  /** Presses the page as a pointer does: the press, then the move of focus. */
  async function pressOutside(field: Element) {
    const outside = document.createElement("button");
    document.body.append(outside);
    stops.push(() => outside.remove());
    outside.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    await nextTick();
    await nextTick();
    // The popup held focus and is gone, so the field has it again, unless the
    // press has ended the edit already.
    expect(!field.isConnected || document.activeElement === field).toBe(true);
    outside.focus();
    await settle();
  }
  it("saves when the page is pressed while the list is open", async () => {
    const save = vi.fn();
    const root = table(
      [editing<Row>(save)],
      [
        {
          key: "tags",
          editable: true,
          editor: { type: "multi-select", options: ["a", "b"] },
        },
      ]
    );
    const editor = await activate(root);
    key(editor, "ArrowDown");
    await settle();
    const option = Array.from(
      document.querySelectorAll<HTMLElement>(".va-select-option")
    ).find((node) => optionText(node) === "b");
    if (!option) throw new Error("Missing option b");
    pickOption(option);
    await settle();
    target(document, '[role="listbox"]').focus();
    expect(save).not.toHaveBeenCalled();
    await pressOutside(editor);
    expect(save).toHaveBeenCalledTimes(1);
    expect(root.querySelector(part("edit-cell-editor"))).toBeNull();
  });
  it("saves when the page is pressed while the calendar is open", async () => {
    const save = vi.fn();
    const root = table(
      [editing<Row>(save)],
      [{ key: "name", editable: true, editor: "date" }]
    );
    const editor = await activateDate(root);
    editor.value = "2024-04-09";
    editor.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    // The field is typed in; the button beside it opens the calendar.
    target(root, ".va-date-input .va-icon").click();
    await settle();
    const day = target(document, ".va-date-picker [tabindex]");
    day.focus();
    expect(document.activeElement).toBe(day);
    expect(save).not.toHaveBeenCalled();
    await pressOutside(editor);
    expect(save).toHaveBeenCalledExactlyOnceWith(rows[0], "name", "2024-04-09");
    expect(root.querySelector(part("edit-cell-editor"))).toBeNull();
  });
  it("focuses the actual boolean checkbox, saves its tick at once and keeps focus in the table", async () => {
    const save = vi.fn();
    const root = table(
      [editing<Row>(save)],
      [{ key: "active", editable: true, editor: "boolean" }]
    );
    const editor = await activate(root);
    expect((editor as HTMLInputElement).type).toBe("checkbox");
    expect(document.activeElement).toBe(editor);
    editor.click();
    await settle();
    expect(save).toHaveBeenCalledExactlyOnceWith(rows[0], "active", false);
    expect(root.contains(document.activeElement)).toBe(true);
    const outside = document.createElement("button");
    document.body.append(outside);
    outside.focus();
    await settle();
    outside.remove();
    expect(save).toHaveBeenCalledTimes(1);
  });
  it.each([
    ["row", false],
    ["row", true],
    ["batch", false],
    ["batch", true],
  ] as const)(
    "uses shared %s save/cancel and history controls in mobile=%s",
    async (mode, mobile) => {
      const save = vi.fn();
      const root = table(
        [
          editing<Row>(vi.fn()),
          mode === "row"
            ? rowEditing<Row>(save, {
                rowEditIcons: { begin: false, save: false, cancel: false },
              })
            : batchEditing<Row>(save),
          dirtyIndicators(),
          editHistory(),
          undoRedoButtons(),
        ],
        undefined,
        mobile
      );
      await settle();
      if (mode === "row") {
        target(root, part("row-edit-begin")).click();
        await settle();
      }
      const editor = target<HTMLInputElement>(
        root,
        `input${part("edit-cell-editor")}`
      );
      await input(editor, "Staged");
      expect(save).not.toHaveBeenCalled();
      target(
        root,
        part(mode === "row" ? "row-edit-save" : "batch-edit-save")
      ).click();
      await settle();
      expect(save).toHaveBeenCalledTimes(1);
      expect(rows[0]?.name).toBe("Ada");
    }
  );
  it("drives genuine Undo and Redo buttons through host-owned rows", async () => {
    const data = shallowRef<Row[]>([
      { id: "a", name: "Ada", active: true, tags: [] },
    ]);
    const save = vi.fn((row: Row, key: string, value: unknown) => {
      data.value = data.value.map((item) =>
        item.id === row.id ? { ...item, [key]: value } : item
      );
    });
    const root = document.createElement("div");
    document.body.append(root);
    const features = [editing<Row>(save), editHistory(), undoRedoButtons()];
    const app = createApp({
      render: () =>
        h(DataTable<Row>, {
          data: data.value,
          columns: [{ key: "name", editable: true }],
          rowKey: (row) => row.id,
          urlSync: false,
          forceMobile: false,
          searchable: false,
          features,
        }),
    });
    app.mount(root);
    stops.push(() => {
      app.unmount();
      root.remove();
    });
    const editor = (await activate(root)) as HTMLInputElement;
    await input(editor, "Grace");
    key(editor, "Enter");
    await settle();
    expect(data.value[0]?.name).toBe("Grace");
    target(root, part("undo-button")).click();
    await settle();
    expect(data.value[0]?.name).toBe("Ada");
    target(root, part("redo-button")).click();
    await settle();
    expect(data.value[0]?.name).toBe("Grace");
    expect(save).toHaveBeenCalledTimes(3);
  });
  it("preserves the host custom editor's draft and native focus contract", async () => {
    const save = vi.fn();
    const root = table(
      [editing<Row>(save)],
      [
        {
          key: "name",
          editable: true,
          editor: {
            type: "custom",
            render: (control: CustomCellEditorCtrl) =>
              h("input", {
                "data-custom-editor": "",
                value: control.draft,
                ref: (node: unknown) =>
                  control.focusRef(
                    node instanceof HTMLInputElement ? node : null
                  ),
                onInput: (event: Event) => {
                  if (event.currentTarget instanceof HTMLInputElement)
                    control.setDraft(event.currentTarget.value);
                },
                onKeydown: control.onKeyDown,
              }),
          },
        },
      ]
    );
    await settle();
    const button = target(root, part("edit-cell-activate"));
    button.focus();
    key(button, "F2");
    await settle();
    const editor = target<HTMLInputElement>(root, "[data-custom-editor]");
    expect(document.activeElement).toBe(editor);
    await input(editor, "Custom");
    key(editor, "Enter");
    await settle();
    expect(save).toHaveBeenCalledExactlyOnceWith(rows[0], "name", "Custom");
  });
});
