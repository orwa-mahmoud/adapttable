import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { sidePanel } from "@adapttable/vue/features";
import { expect } from "vitest";
import { defineComponent, h, shallowRef } from "vue";

import { find, mountTable, settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared suite for the side panel's tabs drives it. */
export interface VueSidePanelTabsKit extends VueKitTable {
  /** The kit's side panel factory. */
  readonly sidePanel: typeof sidePanel;
}

const PANELS = ["One", "Two", "Three"].map((label) => ({
  key: label,
  label,
  content: () => `${label} body`,
}));

/**
 * The arrow keys open the tab beside, the way the table reads, and take the
 * keyboard along. The panel is declared where the table is drawn, so each
 * change hands it a new callback.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function sidePanelTabsTests(
  kit: VueSidePanelTabsKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });
    for (const [dir, forward, back] of [
      ["ltr", "ArrowRight", "ArrowLeft"],
      ["rtl", "ArrowLeft", "ArrowRight"],
    ] as const)
      it(`moves between the tabs with the arrows, ${dir}`, async () => {
        const Tabs = defineComponent({
          inheritAttrs: false,
          setup(_, { attrs }) {
            const open = shallowRef<string | null>("One");
            return () =>
              h(kit.DataTable, {
                ...attrs,
                features: [
                  kit.sidePanel({
                    panels: PANELS,
                    open: open.value,
                    onOpenChange: (key) => {
                      open.value = key;
                    },
                  }),
                ],
              });
          },
        });
        const { root, unmount } = await mountTable(
          { ...kit, DataTable: Tabs },
          {
            dir,
            data: [{ id: "ada" }],
            columns: [{ key: "id", header: "Name" }],
          }
        );
        cleanup.push(unmount);
        const chosen = () => find(root, '[role="tab"][aria-selected="true"]');
        chosen().focus();
        for (const [key, tab] of [
          [forward, "Two"],
          [forward, "Three"],
          [back, "Two"],
        ] as const) {
          document.activeElement?.dispatchEvent(
            new KeyboardEvent("keydown", {
              key,
              code: key,
              bubbles: true,
              cancelable: true,
            })
          );
          await settle();
          expect(chosen().textContent?.trim()).toBe(tab);
          expect(document.activeElement).toBe(chosen());
        }
      });
  });
}
