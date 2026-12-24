import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { expect } from "vitest";
import { type App, type Component, createApp, h, nextTick } from "vue";

/** A Vue kit as the shared suite for a phone list's totals drives it. */
export interface VueSummaryCardKit {
  /** The kit's `DataTable`. */
  readonly DataTable: Component;
  /** The kit's own stylesheet. */
  readonly css: string;
  /** Installs what the kit's components need on an app (a plugin). */
  readonly install?: (app: App) => void;
}

const part = (name: string) => `[data-adapttable-part="${name}"]`;

function find(root: ParentNode, selector: string): HTMLElement {
  const found = root.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}

/** What the stylesheet's plain rules declare for an element, last one first. */
function declared(sheet: CSSStyleSheet, element: Element, name: string) {
  return [...sheet.cssRules]
    .filter((rule): rule is CSSStyleRule => "selectorText" in rule)
    .filter((rule) => element.matches(rule.selectorText))
    .map((rule) => rule.style.getPropertyValue(name))
    .filter(Boolean)
    .at(-1);
}

/**
 * The shared suite for a phone list's totals: they sit on a card that looks
 * like the rows' cards, in the UI library's own colours.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function summaryCardTests(
  kit: VueSummaryCardKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it }) => {
    it("draws a phone list's totals on the kit's card surface", async () => {
      const style = document.createElement("style");
      style.textContent = kit.css;
      document.head.append(style);
      const root = document.createElement("div");
      document.body.append(root);
      const app = createApp({
        render: () =>
          h(kit.DataTable, {
            data: [{ id: "a", name: "Ada", score: 3 }],
            columns: [{ key: "name" }, { key: "score" }],
            rowKey: (row: { id: string }) => row.id,
            urlSync: false,
            forceMobile: true,
            summaryRow: () => ({ score: 3 }),
          }),
      });
      kit.install?.(app);
      app.mount(root);
      try {
        await nextTick();
        await nextTick();
        const { sheet } = style;
        if (!sheet) throw new Error("The stylesheet did not load");
        const total = find(root, part("summary-card"));
        for (const name of ["border", "background"])
          expect(declared(sheet, total, name), name).toContain("var(--");
        for (const name of ["border-radius", "padding"])
          expect(declared(sheet, total, name), name).toBeTruthy();
        const [ofRow, ofTotal] = [part("card"), part("summary-card")].map(
          (card) => find(root, `${card} dl ${part("card-label")}:not(:empty)`)
        );
        for (const name of ["color", "font-size"])
          expect(declared(sheet, ofTotal!, name), name).toBe(
            declared(sheet, ofRow!, name)
          );
      } finally {
        app.unmount();
        root.remove();
        style.remove();
      }
    });
  });
}
