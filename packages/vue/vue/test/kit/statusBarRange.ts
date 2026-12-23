import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { statusBar } from "@adapttable/vue/features";
import { expect } from "vitest";
import { type App, type Component, createApp, h, nextTick } from "vue";

/** A Vue kit as the shared status-bar suite drives it. */
export interface VueStatusBarKit {
  /** The kit's name, as test titles show it. */
  readonly name: string;
  /** The kit's `DataTable`. */
  readonly DataTable: Component;
  /** The kit's status bar factory. */
  readonly statusBar: typeof statusBar;
  /** Installs what the kit's components need on an app (a plugin). */
  readonly install?: (app: App) => void;
}

/** The strip says which rows are on screen before anything is selected. */
export function statusBarRangeTests(
  kit: VueStatusBarKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it }) => {
    it(`shows the row range with nothing selected (${kit.name})`, async () => {
      const root = document.createElement("div");
      document.body.append(root);
      const features = [kit.statusBar()];
      const app = createApp({
        render: () =>
          h(kit.DataTable, {
            data: [
              { id: "a", name: "Ada" },
              { id: "g", name: "Grace" },
            ],
            columns: [{ key: "name", header: "Name" }],
            rowKey: (row: { id: string }) => row.id,
            urlSync: false,
            forceMobile: false,
            features,
          }),
      });
      kit.install?.(app);
      app.mount(root);
      try {
        await nextTick();
        await nextTick();
        expect(
          root.querySelector('[data-adapttable-part="status-bar"]')?.textContent
        ).toContain("Showing 1–2 of 2");
      } finally {
        app.unmount();
        root.remove();
      }
    });
  });
}
