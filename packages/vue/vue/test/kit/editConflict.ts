import { loadEditConflictStore } from "@adapttable/core/binding";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { cards, editing, rowEditing } from "@adapttable/vue/features";
import { expect, vi } from "vitest";

import {
  find,
  type MountedTable,
  mountTable,
  part,
  settle,
  type VueKitTable,
} from "./harness";

/** A Vue kit as the shared edit-conflict suite drives it. */
export interface VueEditConflictKit extends VueKitTable {
  /** The kit's `cards`. */
  readonly cards: typeof cards;
  /** The kit's cell-editing factory. */
  readonly editing: typeof editing;
  /** The kit's row-editing factory. */
  readonly rowEditing: typeof rowEditing;
}

interface Task {
  id: string;
  title: string;
}

const COLUMNS = [{ key: "title", header: "Title", editable: true }];
const SHIP: readonly Task[] = [{ id: "1", title: "Ship" }];
const ARRIVED: readonly Task[] = [{ id: "1", title: "Arrived" }];

/** The native field of the open editor, also inside a library's wrapper. */
const editor = (root: ParentNode) =>
  find<HTMLInputElement>(
    root,
    `input${part("edit-cell-editor")}, ${part("edit-cell-editor")} input`
  );

/**
 * The shared edit-conflict suite: a row that changes under an open editor
 * asks the reader, and both answers do what they say.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function editConflictTests(
  kit: VueEditConflictKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, beforeEach, afterEach }) => {
    const cleanup: (() => void)[] = [];
    // The conflict store loads when an edit first opens; these tests are about
    // the question it asks, so it is loaded up front.
    beforeEach(() => loadEditConflictStore());
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    async function typeInto({ root }: MountedTable) {
      const input = editor(root);
      input.value = "Mine";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await settle();
    }

    for (const mobile of [false, true]) {
      const where = mobile ? "card" : "row";

      const openCell = async () => {
        const onCellEdit = vi.fn();
        const table = await mountTable(kit, {
          data: SHIP,
          columns: COLUMNS,
          forceMobile: mobile,
          features: [kit.cards(), kit.editing<Task>(onCellEdit)],
        });
        cleanup.push(table.unmount);
        find(table.root, part("edit-cell-activate")).dispatchEvent(
          new MouseEvent("dblclick", { bubbles: true })
        );
        await settle();
        await typeInto(table);
        await table.change({ data: ARRIVED });
        return { ...table, onCellEdit };
      };

      it(`asks on a ${where}, then keeps the draft`, async () => {
        const { root, onCellEdit } = await openCell();
        const question = find(root, part("edit-cell-conflict"));
        expect(question.getAttribute("role")).toBe("alert");
        expect(find(root, part("edit-cell-incoming")).textContent).toContain(
          "Arrived"
        );
        const enter = { key: "Enter", bubbles: true, cancelable: true };
        editor(root).dispatchEvent(new KeyboardEvent("keydown", enter));
        await settle();
        expect(onCellEdit).not.toHaveBeenCalled();
        find(root, part("edit-cell-keep-mine")).click();
        await settle();
        expect(root.querySelector(part("edit-cell-conflict"))).toBeNull();
        expect(editor(root).value).toBe("Mine");
        editor(root).dispatchEvent(new KeyboardEvent("keydown", enter));
        await settle();
        expect(onCellEdit).toHaveBeenCalledExactlyOnceWith(
          ARRIVED[0],
          "title",
          "Mine"
        );
      });

      it(`asks on a ${where}, then takes the incoming value`, async () => {
        const { root, onCellEdit } = await openCell();
        find(root, part("edit-cell-take-theirs")).click();
        await settle();
        expect(root.querySelector(part("edit-cell-conflict"))).toBeNull();
        expect(editor(root).value).toBe("Arrived");
        expect(onCellEdit).not.toHaveBeenCalled();
      });

      it(`asks about a field of a ${where} edited as a whole, and saves the answer`, async () => {
        const onRowEdit = vi.fn();
        const table = await mountTable(kit, {
          data: SHIP,
          columns: COLUMNS,
          forceMobile: mobile,
          features: [kit.cards(), kit.rowEditing<Task>(onRowEdit)],
        });
        cleanup.push(table.unmount);
        const { root } = table;
        find(root, part("row-edit-begin")).click();
        await settle();
        await typeInto(table);
        await table.change({ data: ARRIVED });
        expect(find(root, part("edit-cell-incoming")).textContent).toContain(
          "Arrived"
        );
        find(root, part("edit-cell-keep-mine")).click();
        await settle();
        find(root, part("row-edit-save")).click();
        await settle();
        expect(onRowEdit).toHaveBeenCalledExactlyOnceWith(ARRIVED[0], {
          title: "Mine",
        });
      });
    }
  });
}
