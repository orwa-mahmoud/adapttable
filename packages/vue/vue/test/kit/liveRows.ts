import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type {
  editing,
  grouping,
  rowActions,
  rowDetail,
  selection,
} from "@adapttable/vue/features";
import { expect, vi } from "vitest";
import { h } from "vue";

import {
  boxIn,
  find,
  mountTable,
  part,
  settle,
  type VueKitTable,
} from "./harness";

/** A Vue kit as the shared suite for rows that arrive live drives it. */
export interface VueLiveRowsKit extends VueKitTable {
  /** The kit's cell editing factory. */
  readonly editing: typeof editing;
  /** The kit's grouping factory. */
  readonly grouping: typeof grouping;
  /** The kit's row actions factory. */
  readonly rowActions: typeof rowActions;
  /** The kit's row detail factory. */
  readonly rowDetail: typeof rowDetail;
  /** The kit's selection factory. */
  readonly selection: typeof selection;
}

interface Row {
  id: string;
  name: string;
}

const row = (id: string, name = id): Row => ({ id, name });

/**
 * The reader keeps their place while the app replaces the rows: in an open
 * editor, on a row's own control, and in the cell they went to next.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function liveRowsTests(kit: VueLiveRowsKit): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    async function mount(props: Readonly<Record<string, unknown>> = {}) {
      const onCellEdit = vi.fn();
      const table = await mountTable(kit, {
        data: [row("ada"), row("bea"), row("cyd"), row("dan")],
        columns: [{ key: "name", header: "Name", editable: true }],
        features: [kit.editing<Row>(onCellEdit), kit.selection()],
        ...props,
      });
      cleanup.push(table.unmount);
      const cell = (id: string) =>
        find(
          table.root,
          `[data-row-id="${id}"] [data-column-key="name"]:is(td, [role="cell"], [role="gridcell"])`
        );
      const open = async (id: string) => {
        find(cell(id), part("edit-cell-activate")).dispatchEvent(
          new MouseEvent("dblclick", { bubbles: true })
        );
        await settle();
        return find<HTMLInputElement>(cell(id), "input");
      };
      const type = async (input: HTMLInputElement, value: string) => {
        input.value = value;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        await settle();
      };
      return { ...table, cell, onCellEdit, open, type };
    }

    it("keeps the keyboard in an editor whose row moves", async () => {
      const { change, open, type } = await mount();
      const input = await open("bea");
      await type(input, "Beatrix");
      input.setSelectionRange(2, 4);
      await change({
        data: [row("dan"), row("cyd"), row("bea"), row("ada")],
      });
      expect(document.activeElement).toBe(input);
      expect([input.selectionStart, input.selectionEnd]).toEqual([2, 4]);
      expect(input.value).toBe("Beatrix");
    });

    it("keeps the keyboard on the checkbox of a row that moves", async () => {
      const { root, change } = await mount();
      const box = boxIn(root.querySelector('[data-row-id="ada"]'));
      box.focus();
      await change({ data: [row("cyd"), row("dan"), row("bea"), row("ada")] });
      expect(document.activeElement).toBe(box);
    });

    it("goes to the row now in its place once the app removed the row", async () => {
      const { root, change } = await mount();
      const box = (id: string) =>
        boxIn(root.querySelector(`[data-row-id="${id}"]`));
      box("bea").focus();
      await change({ data: [row("ada"), row("cyd"), row("dan")] });
      expect(document.activeElement).toBe(box("cyd"));
      await change({ data: [row("ada"), row("cyd")] });
      expect(document.activeElement).toBe(box("cyd"));
      await change({ data: [row("ada")] });
      expect(document.activeElement).toBe(box("ada"));
    });

    it("goes to the same cell of the next row once an edited row is gone", async () => {
      const { cell, change, onCellEdit, open } = await mount();
      await open("bea");
      await change({ data: [row("ada"), row("cyd"), row("dan")] });
      expect(cell("cyd").contains(document.activeElement)).toBe(true);
      expect(onCellEdit).not.toHaveBeenCalled();
    });

    it("goes to the next row's menu once the row of an open menu is gone", async () => {
      const { root, change } = await mount({
        columns: [{ key: "name", header: "Name" }],
        rowActionsLayout: "menu",
        features: [
          kit.rowActions<Row>([], {
            onDuplicateRow: () => undefined,
            onDeleteRow: () => undefined,
          }),
        ],
      });
      const place = find(
        root,
        `[data-row-id="bea"] ${part("row-actions-trigger")}`
      );
      const trigger = place.matches("button,summary")
        ? place
        : find(place, "button,summary");
      trigger.focus();
      trigger.click();
      // A kit may draw every row's menu, and show the open one.
      const item = await vi.waitFor(() => {
        const shown = [
          ...document.querySelectorAll<HTMLElement>(part("action-button")),
        ].find(
          (entry) =>
            !entry.closest(
              '[data-row-id]:not([data-row-id="bea"]), [style*="display: none"]'
            )
        );
        if (!shown) throw new Error("The menu shows no action");
        return shown;
      });
      item.focus();
      await change({ data: [row("ada"), row("cyd"), row("dan")] });
      await vi.waitFor(() => {
        expect(
          document.activeElement
            ?.closest("[data-row-id]")
            ?.getAttribute("data-row-id")
        ).toBe("cyd");
      });
    });

    it("goes to the group now in its place once a group is gone", async () => {
      const { root, change } = await mount({
        columns: [{ key: "name", header: "Name" }],
        features: [kit.grouping("name")],
      });
      const toggle = (index: number) => {
        const place = root.querySelectorAll(part("group-toggle"))[index];
        const button = place?.matches("button")
          ? place
          : place?.querySelector("button");
        if (!(button instanceof HTMLElement))
          throw new Error("The group has no toggle");
        return button;
      };
      toggle(1).focus();
      await change({ data: [row("ada"), row("cyd"), row("dan")] });
      expect(root.querySelectorAll(part("group-toggle"))).toHaveLength(3);
      expect(document.activeElement).toBe(toggle(1));
    });

    it("goes to the next row from the open detail of a row that is gone", async () => {
      const { root, change } = await mount({
        columns: [{ key: "name", header: "Name" }],
        features: [
          kit.rowDetail<Row>(({ id }) => h("button", { class: "more" }, id)),
        ],
      });
      const expand = find(root, `[data-row-id="bea"] button`);
      expand.click();
      await settle();
      find(root, ".more").focus();
      await change({ data: [row("ada"), row("cyd"), row("dan")] });
      expect(root.querySelector(".more")).toBeNull();
      expect(
        root
          .querySelector('[data-row-id="cyd"]')
          ?.contains(document.activeElement)
      ).toBe(true);
    });

    it("leaves the focus outside the rows alone as rows go", async () => {
      const { root, change } = await mount();
      const all = boxIn(root.querySelector("thead"));
      all.focus();
      await change({ data: [row("cyd")] });
      expect(document.activeElement).toBe(all);
    });

    it("leaves the next cell's editor open while the first one asks", async () => {
      const { cell, change, onCellEdit, open, type } = await mount();
      const first = await open("bea");
      await type(first, "Beatrix");
      await change({
        data: [row("ada"), row("bea", "Bee"), row("cyd"), row("dan")],
      });
      first.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
      );
      await settle();
      find(cell("bea"), part("edit-cell-conflict"));
      const next = await open("cyd");
      expect(document.activeElement).toBe(next);
      expect(onCellEdit).not.toHaveBeenCalled();
    });
  });
}
