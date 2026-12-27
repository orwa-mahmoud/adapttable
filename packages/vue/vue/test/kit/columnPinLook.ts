import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { ColumnMenuSlots } from "@adapttable/vue/adapter";
import { expect } from "vitest";
import { type App, createApp, h, nextTick } from "vue";

/** A Vue kit as the shared pin-button suite drives it. */
export interface VueColumnPinKit {
  /** The kit's button in the Columns menu. */
  readonly Button: ColumnMenuSlots["Button"];
  /** Matches a button in the kit's primary look. */
  readonly primary: string;
  /** Installs what the kit's components need on an app (a plugin). */
  readonly install?: (app: App) => void;
}

/**
 * The shared pin-button suite: the Columns menu fills the pin of a pinned
 * column, which the binding marks as active.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function columnPinTests(
  kit: VueColumnPinKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it }) => {
    it("fills the pin of a pinned column and no other button", async () => {
      const root = document.createElement("div");
      document.body.append(root);
      const button = (part: string, active: boolean) =>
        kit.Button({
          label: part,
          icon: part === "column-menu-pin" ? "pin" : "visible",
          attrs: {
            type: "button",
            "data-adapttable-part": part,
            "data-active": active || undefined,
          },
        });
      const app = createApp({
        render: () =>
          h("div", [
            button("column-menu-pin", true),
            button("column-menu-pin", false),
            button("column-menu-visibility", true),
          ]),
      });
      kit.install?.(app);
      app.mount(root);
      try {
        await nextTick();
        expect(
          [...root.querySelectorAll("button")].map((element) =>
            element.matches(kit.primary)
          )
        ).toEqual([true, false, false]);
      } finally {
        app.unmount();
        root.remove();
      }
    });
  });
}
