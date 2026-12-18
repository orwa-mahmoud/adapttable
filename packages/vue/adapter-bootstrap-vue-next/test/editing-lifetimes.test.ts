import type { ColumnDef, ComposedFeature } from "@adapttable/vue";
import { describe, expect, it, vi } from "vitest";
import { h, KeepAlive, nextTick, ref } from "vue";

import DataTable from "../src/DataTable.vue";
import { batchEditing, editing, rowEditing } from "../src/editing";
import { mount, node } from "./mount";

interface Row {
  id: string;
  name: string;
  tags: string[];
  active: boolean;
}
const data: Row[] = [{ id: "a", name: "Ada", tags: ["a"], active: true }];
const part = (name: string) => `[data-adapttable-part="${name}"]`;
async function tick() {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 20));
  await nextTick();
}
function key(target: HTMLElement, key: string) {
  target.dispatchEvent(
    new KeyboardEvent("keydown", {
      key,
      keyCode: key === "Escape" ? 27 : undefined,
      which: key === "Escape" ? 27 : undefined,
      bubbles: true,
      cancelable: true,
    })
  );
}
type Field = HTMLInputElement | HTMLSelectElement;
const FIELD = ".adapttable-bootstrap-vue-next-editor-host :is(input, select)";
/** Picks `label` on a native select editor, adding it when the select is multiple. */
async function pick(field: Field, label: string) {
  if (!(field instanceof HTMLSelectElement))
    throw new Error("The editor is not a native select");
  const option = [...field.options].find(
    (item) => item.textContent?.trim() === label
  );
  if (!option) throw new Error(`Missing ${label}`);
  if (field.multiple) option.selected = true;
  else field.value = option.value;
  field.dispatchEvent(new Event("change", { bubbles: true }));
  await tick();
}
function props(
  features: readonly ComposedFeature<Row>[],
  columns: readonly ColumnDef<Row>[] = [{ key: "name", editable: true }]
) {
  return {
    data,
    columns,
    rowKey: (row: Row) => row.id,
    urlSync: false,
    searchable: false,
    forceMobile: false,
    features,
  };
}
async function activate(root: ParentNode) {
  await tick();
  const button = node<HTMLButtonElement>(root, part("edit-cell-activate"));
  button.focus();
  key(button, "F2");
  await tick();
  return node<Field>(root, FIELD);
}
async function input(field: HTMLInputElement, value: string) {
  field.value = value;
  field.dispatchEvent(new Event("input", { bubbles: true }));
  await tick();
}

describe("BootstrapVue Next editing control lifetimes", () => {
  it.each(["boolean", "select"] as const)(
    "puts %s validation on the focused native field",
    async (kind) => {
      const save = vi.fn();
      const column: ColumnDef<Row> =
        kind === "boolean"
          ? {
              key: "active",
              editable: true,
              editor: "boolean",
              validate: (value) =>
                value === false ? "Keep active" : undefined,
            }
          : {
              key: "name",
              editable: true,
              editor: { type: "select", options: ["Ada", "Grace"] },
              validate: (value) =>
                value === "Grace" ? "Choose Ada" : undefined,
            };
      const view = mount(() =>
        h(DataTable<Row>, props([editing<Row>(save)], [column]))
      );
      const field = await activate(view.root);
      if (kind === "select") await pick(field, "Grace");
      else {
        field.click();
        await tick();
      }
      key(field, "Enter");
      await tick();
      expect(save).not.toHaveBeenCalled();
      expect(field.getAttribute("aria-invalid")).toBe("true");
      expect(field.getAttribute("aria-describedby")).toBe(
        node<HTMLElement>(view.root, part("edit-cell-error")).id
      );
    }
  );
  it("does not commit or cancel while the native input is composing", async () => {
    const save = vi.fn();
    const view = mount(() => h(DataTable<Row>, props([editing<Row>(save)])));
    const field = await activate(view.root);
    if (!(field instanceof HTMLInputElement))
      throw new Error("The text editor is not an input");
    await input(field, "Composing");
    field.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        isComposing: true,
        bubbles: true,
        cancelable: true,
      })
    );
    field.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        keyCode: 27,
        which: 27,
        isComposing: true,
        bubbles: true,
        cancelable: true,
      })
    );
    await tick();
    expect(save).not.toHaveBeenCalled();
    expect(field.isConnected).toBe(true);
    key(field, "Enter");
    await tick();
    expect(save).toHaveBeenCalledExactlyOnceWith(data[0], "name", "Composing");
  });
  // A native multiple select is an inline list with no popup of its own, so
  // there is no popup Escape to keep from the editor.
  it("stages multiple choice and commits it on Enter", async () => {
    const save = vi.fn();
    const view = mount(() =>
      h(
        DataTable<Row>,
        props(
          [editing<Row>(save)],
          [
            {
              key: "tags",
              editable: true,
              editor: { type: "multi-select", options: ["a", "b"] },
            },
          ]
        )
      )
    );
    const field = await activate(view.root);
    expect(field instanceof HTMLSelectElement && field.multiple).toBe(true);
    await pick(field, "b");
    expect(save).not.toHaveBeenCalled();
    expect(field.isConnected).toBe(true);
    key(field, "Enter");
    await tick();
    expect(save).toHaveBeenCalledExactlyOnceWith(data[0], "tags", ["a", "b"]);
  });
  it.each(["text", "select", "multi-select", "boolean"] as const)(
    "retires a cached %s editor and ignores detached events",
    async (kind) => {
      const active = ref(true);
      const save = vi.fn();
      const columns: Record<typeof kind, ColumnDef<Row>> = {
        text: { key: "name", editable: true },
        boolean: { key: "active", editable: true, editor: "boolean" },
        select: {
          key: "name",
          editable: true,
          editor: { type: "select", options: ["Ada", "Grace"] },
        },
        "multi-select": {
          key: "tags",
          editable: true,
          editor: { type: "multi-select", options: ["a", "b"] },
        },
      };
      const column = columns[kind];
      const features = [editing<Row>(save)];
      const view = mount(() =>
        h(KeepAlive, null, {
          default: () =>
            active.value
              ? h(DataTable<Row>, {
                  key: "table",
                  ...props(features, [column]),
                })
              : h("span"),
        })
      );
      const original = await activate(view.root);
      active.value = false;
      await tick();
      expect(original.isConnected).toBe(false);
      key(original, "Enter");
      original.click();
      await tick();
      expect(save).not.toHaveBeenCalled();
      active.value = true;
      await tick();
      key(original, "Enter");
      await tick();
      expect(save).not.toHaveBeenCalled();
      const restored = node<Field>(view.root, FIELD);
      expect(restored).not.toBe(original);
      restored.focus();
      key(restored, "Escape");
      await tick();
      expect(view.root.querySelector(part("edit-cell-editor"))).toBeNull();
      expect(document.activeElement).toBe(
        node(view.root, part("edit-cell-activate"))
      );
      view.unmount();
      key(original, "Enter");
      expect(save).not.toHaveBeenCalled();
    }
  );
  it.each(["row", "batch"] as const)(
    "retains a failed %s save for retry and supports cancel",
    async (mode) => {
      const save = vi
        .fn()
        .mockRejectedValueOnce(new Error("Offline"))
        .mockResolvedValueOnce(undefined);
      const features = [
        mode === "row" ? rowEditing<Row>(save) : batchEditing<Row>(save),
      ];
      const view = mount(() => h(DataTable<Row>, props(features)));
      await tick();
      if (mode === "row") {
        node<HTMLButtonElement>(view.root, part("row-edit-begin")).click();
        await tick();
      }
      const field = node<HTMLInputElement>(
        view.root,
        `input${part("edit-cell-editor")}`
      );
      await input(field, "Staged");
      node<HTMLButtonElement>(view.root, part(`${mode}-edit-save`)).click();
      await tick();
      expect(save).toHaveBeenCalledTimes(1);
      expect(view.root.textContent).toContain("Offline");
      expect(field.value).toBe("Staged");
      node<HTMLButtonElement>(view.root, part(`${mode}-edit-save`)).click();
      await tick();
      expect(save).toHaveBeenCalledTimes(2);
      if (mode === "row") {
        node<HTMLButtonElement>(view.root, part("row-edit-begin")).click();
        await tick();
      }
      const next = node<HTMLInputElement>(
        view.root,
        `input${part("edit-cell-editor")}`
      );
      await input(next, "Discard");
      node<HTMLButtonElement>(view.root, part(`${mode}-edit-cancel`)).click();
      await tick();
      expect(save).toHaveBeenCalledTimes(2);
      expect(data[0]?.name).toBe("Ada");
    }
  );
});
