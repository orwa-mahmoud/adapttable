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

/**
 * The host's class reaches the field the reader types in, and a multiple
 * choice says what is chosen.
 */
export function filterHeaderInputTests(
  kit: VueFilterHeaderInputKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it }) => {
    it(`says what a header's multiple choice holds (${kit.name})`, async () => {
      const root = document.createElement("div");
      document.body.append(root);
      const app = createApp({
        render: () =>
          h("table", [
            h("thead", [
              h(kit.FilterHeaderRow, {
                columns: [{ key: "status" }],
                defs: [
                  {
                    key: "status",
                    type: "multiSelect",
                    label: "Status",
                    options: [
                      { value: "a", label: "Active" },
                      { value: "b", label: "Paused" },
                    ],
                  },
                ],
                source: {
                  extra: { status: ["a"] },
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
      try {
        await nextTick();
        await nextTick();
        const named = [...root.querySelectorAll("[aria-label]")].filter(
          (element) =>
            element.matches("button, summary, input, [role=combobox]")
        );
        const said = named.map((element) => [
          element.getAttribute("aria-label"),
          element instanceof HTMLInputElement ? element.value : "",
        ]);
        expect(said.flat().join(" ")).toContain("Status");
        expect(said.flat().join(" ")).toContain("Active");
      } finally {
        app.unmount();
        root.remove();
      }
    });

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
