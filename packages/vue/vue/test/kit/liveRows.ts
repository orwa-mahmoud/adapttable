import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { editing, selection } from "@adapttable/vue/features";
import { expect, vi } from "vitest";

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

    async function mount() {
      const onCellEdit = vi.fn();
      const table = await mountTable(kit, {
        data: [row("ada"), row("bea"), row("cyd"), row("dan")],
        columns: [{ key: "name", header: "Name", editable: true }],
        features: [kit.editing<Row>(onCellEdit), kit.selection()],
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
