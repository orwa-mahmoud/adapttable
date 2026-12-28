import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { cellNavigation, editing } from "@adapttable/vue/features";
import { expect, vi } from "vitest";

import {
  find,
  type MountedTable,
  mountTable,
  part,
  settle,
  type VueKitTable,
} from "./harness";

/** A Vue kit as the shared grid-gesture suite drives it. */
export interface VueGridGesturesKit extends VueKitTable {
  /** The kit's cell-navigation factory. */
  readonly cellNavigation: typeof cellNavigation;
  /** The kit's editing factory. */
  readonly editing: typeof editing;
}

interface Row {
  id: string;
  name: string;
  status: string;
  code: string;
}

const ROWS: readonly Row[] = [
  { id: "a", name: "Ada", status: "open", code: "A1" },
  { id: "g", name: "Grace", status: "open", code: "G1" },
];
const COLUMNS = [
  { key: "name", header: "Name", editable: true },
  {
    key: "status",
    header: "Status",
    editable: true,
    editor: {
      type: "select",
      options: [
        { value: "open", label: "Open" },
        { value: "review", label: "In review" },
      ],
    },
  },
  { key: "code", header: "Code" },
];

async function press(cell: HTMLElement, key: string, init: KeyboardEventInit) {
  cell.dispatchEvent(
    new KeyboardEvent("keydown", {
      key,
      bubbles: true,
      cancelable: true,
      ...init,
    })
  );
  await settle();
}

/** Holds `text` on the clipboard and returns how to put the old one back. */
function holdClipboard(text: string): () => void {
  const before = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { readText: () => Promise.resolve(text) },
  });
  return () => {
    if (before) Object.defineProperty(navigator, "clipboard", before);
    else Reflect.deleteProperty(navigator, "clipboard");
  };
}

/**
 * The shared grid-gesture suite: a paste and a fill write through the kit's
 * own cells, once for the whole gesture.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function gridGestureTests(
  kit: VueGridGesturesKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    async function mount() {
      const onPaste = vi.fn();
      const onFill = vi.fn();
      const table = await mountTable(kit, {
        data: ROWS,
        columns: COLUMNS,
        features: [
          kit.cellNavigation<Row>({ onPaste, onFill }),
          kit.editing<Row>(vi.fn()),
        ],
      });
      cleanup.push(table.unmount);
      return { ...table, onPaste, onFill };
    }
    const cell = ({ root }: Pick<MountedTable, "root">, address: string) =>
      find(root, `[data-grid-cell="${address}"]`);
    async function paste(
      table: Pick<MountedTable, "root">,
      address: string,
      text: string
    ) {
      cleanup.push(holdClipboard(text));
      const target = cell(table, address);
      target.focus();
      await press(target, "v", { ctrlKey: true });
    }

    it("pastes a line across the cells in one write, a choice by its label", async () => {
      const table = await mount();
      await paste(table, "0:0", "Zoe\tIn review\tZ9");
      expect(table.onPaste).toHaveBeenCalledOnce();
      expect(table.onPaste.mock.calls[0]?.[0]).toEqual([
        expect.objectContaining({
          row: ROWS[0],
          columnKey: "name",
          value: "Zoe",
        }),
        expect.objectContaining({
          row: ROWS[0],
          columnKey: "status",
          value: "review",
        }),
      ]);
    });

    /** What a browser does as the pointer presses an element. */
    async function click(target: HTMLElement) {
      const press = { bubbles: true, cancelable: true, button: 0 };
      if (target.dispatchEvent(new MouseEvent("mousedown", press)))
        target.closest<HTMLElement>("button,input,[tabindex]")?.focus();
      target.dispatchEvent(new MouseEvent("mouseup", press));
      target.click();
      await settle();
    }

    it("pastes where the reader clicked last, on the text of a cell too", async () => {
      const table = await mount();
      cleanup.push(holdClipboard("Zoe"));
      const first = cell(table, "0:0");
      first.focus();
      await press(first, "ArrowDown", { shiftKey: true });
      const text = find(cell(table, "1:0"), part("edit-cell-activate"));
      await click(text);
      await press(text, "v", { ctrlKey: true });
      expect(table.onPaste.mock.calls[0]?.[0]).toEqual([
        expect.objectContaining({ row: ROWS[1], value: "Zoe" }),
      ]);
    });

    it("moves on from the cell whose control has the keyboard", async () => {
      const table = await mount();
      cell(table, "0:0").focus();
      await settle();
      const text = find(cell(table, "1:0"), part("edit-cell-activate"));
      text.focus();
      await settle();
      await press(text, "ArrowUp", {});
      expect(document.activeElement).toBe(cell(table, "0:0"));
    });

    it("keeps an editor open while the reader clicks in it", async () => {
      const table = await mount();
      find(cell(table, "0:0"), part("edit-cell-activate")).dispatchEvent(
        new MouseEvent("dblclick", { bubbles: true })
      );
      await settle();
      const input = find<HTMLInputElement>(cell(table, "0:0"), "input");
      await click(input);
      expect(document.activeElement).toBe(input);
    });

    it("leaves a column nobody can edit as it is", async () => {
      const table = await mount();
      await paste(table, "0:2", "Z9");
      expect(table.onPaste).not.toHaveBeenCalled();
    });

    it("fills the selected cells below from the first one", async () => {
      const table = await mount();
      const first = cell(table, "0:0");
      first.focus();
      await press(first, "ArrowDown", { shiftKey: true });
      await press(cell(table, "1:0"), "d", { ctrlKey: true });
      expect(table.onFill).toHaveBeenCalledOnce();
      expect(table.onFill.mock.calls[0]?.[0]).toEqual([
        expect.objectContaining({
          row: ROWS[1],
          columnKey: "name",
          value: "Ada",
        }),
      ]);
    });

    it("draws only the rows the focus moves between", async () => {
      const drawn: string[] = [];
      const table = await mountTable(kit, {
        data: ["a", "b", "c", "d", "e"].map((id) => ({ id, name: id })),
        columns: [
          {
            key: "name",
            cell: ({ row }: { row: Row }) => {
              drawn.push(row.id);
              return row.name;
            },
          },
        ],
        features: [kit.cellNavigation<Row>({ onFill: vi.fn() })],
      });
      cleanup.push(table.unmount);
      const first = cell(table, "0:0");
      first.focus();
      await settle();
      drawn.length = 0;
      await press(first, "ArrowDown", {});
      expect(document.activeElement).toBe(cell(table, "1:0"));
      expect(new Set(drawn)).toEqual(new Set(["a", "b"]));
    });

    it("moves the fill handle with the selection", async () => {
      const table = await mount();
      const holder = () =>
        find(table.root, part("fill-handle"))
          .closest("[data-grid-cell]")
          ?.getAttribute("data-grid-cell");
      const first = cell(table, "0:0");
      first.focus();
      await press(first, "ArrowDown", { shiftKey: true });
      expect(holder()).toBe("1:0");
      await press(cell(table, "1:0"), "ArrowRight", { shiftKey: true });
      expect(holder()).toBe("1:1");
      expect(table.root.querySelectorAll(part("fill-handle"))).toHaveLength(1);
    });
  });
}
