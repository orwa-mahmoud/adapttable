import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { resolveLabels } from "@adapttable/vue/adapter";
import type { editing } from "@adapttable/vue/features";
import { expect, vi } from "vitest";
import { type Component, createApp, h } from "vue";

import { find, mountTable, part, settle, type VueKitTable } from "./harness";

/** A Vue kit with a date picker as the shared on-demand suite drives it. */
export interface VueDateOnDemandKit extends VueKitTable {
  /** The kit's `FilterHeaderRow`. */
  readonly FilterHeaderRow: Component;
  readonly editing: typeof editing;
  /** The kit's date picker module, held back until it is let through. */
  readonly picker: {
    /** How often the module was asked for. */
    readonly loads: () => number;
    readonly arrive: () => void;
  };
}

interface Row {
  id: string;
  day: string;
}

/**
 * The shared suite for a kit's date picker: a table without a date never asks
 * for it, a date field asks once, and an editor stays open while it arrives.
 *
 * @param kit - The kit under test. The tests share one module, in their order.
 * @returns The tests, for the kit's runner to register.
 */
export function dateOnDemandTests(
  kit: VueDateOnDemandKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    /** Draws a header's filter for each column. */
    async function header(
      type: "text" | "dateRange",
      keys: readonly string[]
    ): Promise<HTMLElement> {
      const root = document.createElement("div");
      document.body.append(root);
      const app = createApp({
        render: () =>
          h("table", [
            h("thead", [
              h(kit.FilterHeaderRow, {
                columns: keys.map((key) => ({ key })),
                defs: keys.map((key) => ({ key, type, label: key })),
                source: {
                  extra: {},
                  setExtra: () => undefined,
                  setExtras: () => undefined,
                },
                labels: resolveLabels(undefined),
              }),
            ]),
          ]),
      });
      kit.install?.(app);
      app.mount(root);
      cleanup.push(() => {
        app.unmount();
        root.remove();
      });
      await settle();
      return root;
    }
    const native = (root: ParentNode) =>
      root.querySelectorAll('input[type="date"]').length;

    it("asks for no date picker while every filter is a text", async () => {
      const root = await header("text", ["name", "team"]);
      expect(root.querySelector("input")).not.toBeNull();
      expect(kit.picker.loads()).toBe(0);
    });

    it("asks once, and keeps an editor's value, focus and edit as it arrives", async () => {
      const save = vi.fn();
      const table = await mountTable(kit, {
        data: [{ id: "a", day: "2026-10-06" }] satisfies Row[],
        columns: [{ key: "day", editable: true, editor: "date" }],
        features: [kit.editing<Row>(save)],
      });
      cleanup.push(table.unmount);
      const filters = await header("dateRange", ["from", "to"]);
      const begin = find(table.root, part("edit-cell-activate"));
      begin.focus();
      begin.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "F2",
          bubbles: true,
          cancelable: true,
        })
      );
      await settle();
      const editor = () =>
        find<HTMLInputElement>(
          table.root,
          `${part("edit-cell-editor")} input, input${part("edit-cell-editor")}`
        );
      const first = editor();
      expect(first.type).toBe("date");
      expect(first.value).toBe("2026-10-06");
      expect(document.activeElement).toBe(first);
      expect(native(filters)).toBeGreaterThan(1);
      expect(kit.picker.loads()).toBe(1);

      kit.picker.arrive();
      await vi.waitFor(() => expect(editor().type).not.toBe("date"));
      await settle();
      expect(document.activeElement).toBe(editor());
      expect(editor().value).toContain("2026");
      expect(save).not.toHaveBeenCalled();
      expect(native(filters)).toBe(0);

      const later = await header("dateRange", ["due"]);
      expect(native(later)).toBe(0);
      expect(kit.picker.loads()).toBe(1);
    });
  });
}
