import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { resolveLabels } from "@adapttable/vue/adapter";
import { expect } from "vitest";
import { type App, type Component, createApp, h, nextTick } from "vue";

/** A Vue kit as the shared header-input suite drives it. */
export interface VueFilterHeaderInputKit {
  /** The kit's name, as test titles show it. */
  readonly name: string;
  /** The kit's `FilterHeaderRow`. */
  readonly FilterHeaderRow: Component;
  /** Installs what the kit's components need on an app (a plugin). */
  readonly install?: (app: App) => void;
}

/** The host's class reaches the field the reader types in. */
export function filterHeaderInputTests(
  kit: VueFilterHeaderInputKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it }) => {
    it(`styles the header's real search input with the host's class (${kit.name})`, async () => {
      const root = document.createElement("div");
      document.body.append(root);
      const source = {
        extra: {},
        setExtra: () => undefined,
        setExtras: () => undefined,
      };
      const app = createApp({
        render: () =>
          h("table", [
            h("thead", [
              h(kit.FilterHeaderRow, {
                columns: [{ key: "name" }],
                defs: [{ key: "name", type: "text", label: "Name" }],
                source,
                labels: resolveLabels(undefined),
                classNames: { filterHeaderInput: "compact-search" },
              }),
            ]),
          ]),
      });
      kit.install?.(app);
      app.mount(root);
      try {
        await nextTick();
        await nextTick();
        const input = root.querySelector<HTMLInputElement>(
          '[data-adapttable-part="filter-header-cell"] input'
        );
        expect(input).not.toBeNull();
        expect(input?.classList.contains("compact-search")).toBe(true);
      } finally {
        app.unmount();
        root.remove();
      }
    });
  });
}
