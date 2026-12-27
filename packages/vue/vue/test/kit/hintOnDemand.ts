import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { expect, vi } from "vitest";
import { type App, createApp, h, type VNodeChild } from "vue";

import { find, settle } from "./harness";

/** A Vue kit whose tooltip is loaded on demand, as this suite drives it. */
export interface VueHintOnDemandKit {
  /** Draws one of the kit's buttons with the kit's hint. */
  readonly hinted: (hint: {
    readonly text: string;
    readonly name: string;
  }) => VNodeChild;
  /** The selector of the kit's tooltip on the page. */
  readonly tip: string;
  /** Installs what the kit's components need on an app (a plugin). */
  readonly install?: (app: App) => void;
  /** Draws what the kit's tooltip has to stand in. */
  readonly within?: (child: () => VNodeChild) => VNodeChild;
}

/**
 * The shared suite for a tooltip on demand: the native `title` first, then the
 * kit's tooltip for the same element, and no focus moved.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function hintOnDemandTests(
  kit: VueHintOnDemandKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it }) => {
    it("shows the kit's tooltip for the control that had the native title", async () => {
      const root = document.createElement("div");
      document.body.append(root);
      const child = () => [
        kit.hinted({ text: "Apply this view", name: "Mine" }),
        h("input", { "aria-label": "Elsewhere" }),
      ];
      const app = createApp({
        render: () => h("div", [kit.within ? kit.within(child) : child()]),
      });
      kit.install?.(app);
      app.mount(root);
      const shown = () =>
        document.querySelector(kit.tip)?.textContent?.includes("Apply") ===
        true;
      try {
        await settle();
        const button = find(root, "button");
        const elsewhere = find(root, 'input[aria-label="Elsewhere"]');
        expect(button.title).toBe("Apply this view");
        expect(document.querySelector(kit.tip)).toBeNull();
        button.dispatchEvent(new MouseEvent("pointerenter"));
        await vi.waitFor(() => expect(shown()).toBe(true), { timeout: 3000 });
        expect(find(root, "button")).toBe(button);
        expect(button.hasAttribute("title")).toBe(false);
        expect(button.getAttribute("aria-description")).toBe("Apply this view");
        elsewhere.focus();
        button.dispatchEvent(new MouseEvent("pointerleave"));
        await settle();
        expect(document.activeElement).toBe(elsewhere);
      } finally {
        app.unmount();
        root.remove();
      }
    });
  });
}
