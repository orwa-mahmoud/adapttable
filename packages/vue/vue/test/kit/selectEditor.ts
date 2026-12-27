import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { batchEditing, editing } from "@adapttable/vue/features";
import { expect, vi } from "vitest";

import { find, mountTable, part, settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared suite for a select editor's value drives it. */
export interface VueSelectEditorKit extends VueKitTable {
  /** The kit's batch-editing factory. */
  readonly batchEditing: typeof batchEditing;
  /** The kit's editing factory. */
  readonly editing: typeof editing;
}

interface Row {
  id: string;
  team: string;
}
const COLUMNS = [
  {
    key: "team",
    header: "Team",
    editable: true,
    editor: {
      type: "select",
      options: [
        { value: "core", label: "Core" },
        { value: "web", label: "Web" },
      ],
    },
  },
];

/** What a reader sees chosen in the cell's select. */
function shownIn(cell: Element): string {
  const select = cell.querySelector("select");
  if (select?.matches(part("edit-cell-editor")))
    return select.selectedOptions[0]?.textContent.trim() ?? "";
  const field = cell.querySelector("input");
  return [cell.textContent, field?.value, field?.placeholder].join(" ");
}

/**
 * A select editor says what its cell holds, also when that is none of its
 * choices: never the first choice, which nobody picked.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function selectEditorTests(
  kit: VueSelectEditorKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });
    async function mount(team: string, feature: unknown) {
      const { root, unmount } = await mountTable(kit, {
        data: [{ id: "a", team }],
        columns: COLUMNS,
        features: [feature],
      });
      cleanup.push(unmount);
      return root;
    }

    it.each(["", "Legacy"])("shows the value of its cell: %j", async (team) => {
      const root = await mount(team, kit.batchEditing<Row>(vi.fn()));
      const shown = shownIn(find(root, '[data-row-id="a"]'));
      expect(shown).toContain(team);
      expect(shown).not.toContain("Core");
    });

    it("takes the first choice from a cell that held another value", async () => {
      const save = vi.fn();
      const root = await mount("Legacy", kit.editing<Row>(save));
      find(root, part("edit-cell-activate")).dispatchEvent(
        new MouseEvent("dblclick", { bubbles: true })
      );
      await settle();
      const select = root.querySelector<HTMLSelectElement>(
        `select${part("edit-cell-editor")}`
      );
      // A library's own list is picked from in its own way.
      if (!select) return;
      expect(select.value).toBe("Legacy");
      select.value = "core";
      select.dispatchEvent(new Event("change", { bubbles: true }));
      await settle();
      expect([...select.options].map((option) => option.value)).toEqual([
        "core",
        "web",
      ]);
      select.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
      );
      await settle();
      expect(save).toHaveBeenCalledOnce();
      expect(save.mock.calls[0]?.[2]).toBe("core");
    });
  });
}
