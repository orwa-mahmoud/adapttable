import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { ConfirmRequest } from "@adapttable/vue";
import type { createAdapterSearchFeature } from "@adapttable/vue/adapter";
import {
  type batchEditing,
  type bulkActions,
  type cards,
  type editHistory,
  type editing,
  type rowActions,
  type rowReorder,
  type selection,
  type undoRedoButtons,
} from "@adapttable/vue/features";
import { expect, vi } from "vitest";

import { find, mountTable, part, settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared suite for a kept focus drives it. */
export interface VueFocusKeptKit extends VueKitTable {
  readonly batchEditing: typeof batchEditing;
  readonly bulkActions: typeof bulkActions;
  readonly cards: typeof cards;
  readonly editHistory: typeof editHistory;
  readonly editing: typeof editing;
  readonly rowActions: typeof rowActions;
  readonly rowReorder: typeof rowReorder;
  readonly search: ReturnType<typeof createAdapterSearchFeature>;
  readonly selection: typeof selection;
  readonly undoRedoButtons: typeof undoRedoButtons;
}

interface Row {
  id: string;
  name: string;
}
const ROWS: readonly Row[] = ["ada", "bea", "cy"].map((id) => ({
  id,
  name: id,
}));
const COLUMNS = [{ key: "name", header: "Name" }];

/** The control a reader focuses in a part: a library may wrap its own. */
function controlOf(element: HTMLElement): HTMLElement {
  return element.matches("button,input")
    ? element
    : (element.querySelector<HTMLElement>("button,input") ?? element);
}

/** The part and the row that hold the focus. */
function focused() {
  const held = document.activeElement;
  return {
    part: held
      ?.closest("[data-adapttable-part]")
      ?.getAttribute("data-adapttable-part"),
    row: held?.closest("[data-row-id]")?.getAttribute("data-row-id"),
  };
}

/**
 * The keyboard stays in the table when a press moves, turns off or removes
 * the very button that was pressed.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function focusKeptTests(
  kit: VueFocusKeptKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    async function mount(props: Readonly<Record<string, unknown>>) {
      const table = await mountTable(kit, {
        data: ROWS,
        columns: COLUMNS,
        ...props,
      });
      cleanup.push(table.unmount);
      const press = async (element: HTMLElement) => {
        const control = controlOf(element);
        control.focus();
        expect(document.activeElement).toBe(control);
        control.click();
        await settle();
      };
      return { ...table, press };
    }
    const inRow = (root: ParentNode, id: string, name: string) =>
      find(root, `[data-row-id="${id}"] ${part(name)}`);

    it("follows a row to the top, and on to the button that still moves it", async () => {
      let rows = [...ROWS];
      const { root, change, press } = await mount({
        forceMobile: true,
        features: [
          kit.cards(),
          kit.rowReorder<Row>((from, to) => {
            rows = [...rows];
            rows.splice(to, 0, ...rows.splice(from, 1));
          }),
        ],
      });
      await press(inRow(root, "cy", "row-reorder-up"));
      // The host saves first, and shows the new order in its own time.
      await change({ data: rows });
      expect(focused()).toEqual({ part: "row-reorder-up", row: "cy" });
      await press(inRow(root, "cy", "row-reorder-up"));
      await change({ data: rows });
      expect(focused()).toEqual({ part: "row-reorder-down", row: "cy" });
    });

    it("goes to the next row once a confirmed delete took its row away", async () => {
      let asked: ConfirmRequest | undefined;
      let rows = ROWS;
      const { root, change, press } = await mount({
        confirm: (request: ConfirmRequest) => {
          asked = request;
        },
        features: [
          kit.rowActions<Row>([], {
            onDeleteRow: (row) => {
              rows = rows.filter((other) => other.id !== row.id);
            },
          }),
        ],
      });
      await press(inRow(root, "ada", "action-button"));
      asked?.onConfirm();
      await change({ data: rows });
      expect(focused()).toEqual({ part: "action-button", row: "bea" });
    });

    it("goes to the next row's menu once a delete from the menu took its row", async () => {
      let rows = ROWS;
      const { root, change, press } = await mount({
        rowActionsLayout: "menu",
        confirm: (request: ConfirmRequest) => request.onConfirm(),
        features: [
          kit.rowActions<Row>([], {
            onDuplicateRow: () => undefined,
            onDeleteRow: (row) => {
              rows = rows.filter((other) => other.id !== row.id);
            },
          }),
        ],
      });
      await press(inRow(root, "ada", "row-actions-trigger"));
      const item = await vi.waitFor(() => {
        const found = [
          ...document.querySelectorAll<HTMLElement>(part("action-button")),
        ].find((element) => /delete/i.test(element.outerHTML));
        if (!found) throw new Error("The menu has no Delete");
        return found;
      });
      item.focus();
      item.click();
      await settle();
      await change({ data: rows });
      expect(focused().row).toBe("bea");
    });

    it("goes to Redo once nothing is left to undo, and back", async () => {
      const { root, press } = await mount({
        columns: [{ key: "name", header: "Name", editable: true }],
        features: [
          kit.editing<Row>(() => undefined),
          kit.editHistory(),
          kit.undoRedoButtons(),
        ],
      });
      inRow(root, "ada", "edit-cell-activate").dispatchEvent(
        new MouseEvent("dblclick", { bubbles: true })
      );
      await settle();
      const field = find<HTMLInputElement>(root, "tbody input");
      field.value = "Ada";
      field.dispatchEvent(new Event("input", { bubbles: true }));
      await settle();
      field.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
      );
      await settle();
      await press(find(root, part("undo-button")));
      expect(focused().part).toBe("redo-button");
      await press(find(root, part("redo-button")));
      expect(focused().part).toBe("undo-button");
    });

    it("stays in the table once a batch is saved, at once or later", async () => {
      for (const saving of [undefined, Promise.resolve()]) {
        const { root, press } = await mount({
          columns: [{ key: "name", header: "Name", editable: true }],
          features: [kit.search(), kit.batchEditing<Row>(() => saving)],
        });
        const field = find<HTMLInputElement>(root, "tbody input");
        field.value = "Grace";
        field.dispatchEvent(new Event("input", { bubbles: true }));
        await settle();
        await press(find(root, part("batch-edit-save")));
        expect(root.querySelector(part("batch-edit-bar"))).toBeNull();
        expect(root.contains(document.activeElement)).toBe(true);
      }
    });

    it("stays in the table once a bulk action cleared the selection", async () => {
      const { root, press } = await mount({
        features: [
          kit.search(),
          kit.selection({ defaultSelectedIds: ["ada"] }),
          kit.bulkActions([
            { key: "archive", label: "Archive", onClick: () => undefined },
          ]),
        ],
      });
      await press(find(root, part("bulk-button")));
      expect(root.querySelector(part("bulk-bar"))).toBeNull();
      expect(root.contains(document.activeElement)).toBe(true);
    });

    it("goes to the search field once an empty view cleared the search", async () => {
      const { root, press } = await mount({
        features: [kit.search()],
        defaults: { search: "nobody" },
      });
      await press(find(root, part("empty-clear")));
      expect(root.querySelectorAll("tbody [data-row-id]")).toHaveLength(3);
      expect(document.activeElement?.matches("input")).toBe(true);
    });

    it("stays in the table once a retry brought the rows", async () => {
      const { root, change, press } = await mount({
        data: [],
        error: new Error("offline"),
        refetch: () => undefined,
        features: [kit.search()],
      });
      await press(find(root, part("retry-button")));
      await change({ error: null, isLoading: true });
      await change({ data: ROWS, isLoading: false });
      expect(root.contains(document.activeElement)).toBe(true);
    });

    it("leaves the focus where the reader put it meanwhile", async () => {
      let rows = ROWS;
      const { root, change, press } = await mount({
        confirm: (request: ConfirmRequest) => request.onConfirm(),
        features: [
          kit.search(),
          kit.rowActions<Row>([], {
            onDeleteRow: (row) => {
              rows = rows.filter((other) => other.id !== row.id);
            },
          }),
        ],
      });
      await press(inRow(root, "ada", "action-button"));
      const field = find(root, "input");
      field.focus();
      await change({ data: rows });
      expect(document.activeElement).toBe(field);
    });
  });
}
