import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { selection } from "@adapttable/vue/features";
import { expect } from "vitest";

import { boxIn, find, mountTable, settle, type VueKitTable } from "./harness";

/** A Vue kit whose own stylesheet colours its checkbox. */
export interface VueTickContrastKit extends VueKitTable {
  /** The kit's selection factory. */
  readonly selection: typeof selection;
  /** The kit's stylesheet. */
  readonly css: string;
  /** The element that holds the tick, once checked. */
  readonly box: string;
  /** What the kit's colour properties begin with, such as `--at-reka`. */
  readonly prefix: string;
}

const LIGHT = { accent: "#6d28d9", background: "#ffffff" };
const DARK = { accent: "#c4a5fd", background: "#1c202b" };

/** The WCAG contrast of two `#rrggbb` or `rgb()` colours. */
function contrast(first: string, second: string): number {
  const luminance = (color: string) => {
    const parts = color.startsWith("#")
      ? [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16))
      : (color.match(/\d+/g) ?? []).slice(0, 3).map(Number);
    const [red = 0, green = 0, blue = 0] = parts.map((part) => {
      const share = part / 255;
      return share <= 0.04045
        ? share / 12.92
        : ((share + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const [high = 0, low = 0] = [luminance(first), luminance(second)].sort(
    (one, other) => other - one
  );
  return (high + 0.05) / (low + 0.05);
}

/**
 * The tick of a selected row stays readable on the accent, whether an app's
 * colours are dark on light or light on dark.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function tickContrastTests(
  kit: VueTickContrastKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });
    for (const [name, colors] of Object.entries({ light: LIGHT, dark: DARK }))
      it(`draws a readable tick, ${name}`, async () => {
        const sheet = document.createElement("style");
        // jsdom reads no custom properties, so the app's colours go in here.
        sheet.textContent = Object.entries(colors).reduce(
          (css, [part, color]) =>
            css.replaceAll(
              new RegExp(`var\\(${kit.prefix}-${part}(, [^)]+)?\\)`, "g"),
              color
            ),
          kit.css
        );
        document.head.append(sheet);
        const { root, unmount } = await mountTable(kit, {
          data: [{ id: "ada" }],
          columns: [{ key: "id", header: "Name" }],
          features: [kit.selection()],
        });
        cleanup.push(unmount, () => {
          sheet.remove();
        });
        boxIn(root.querySelector('[data-row-id="ada"]')).click();
        await settle();
        const drawn = find(root, `[data-row-id="ada"] ${kit.box}`);
        const { color, backgroundColor } = getComputedStyle(drawn);
        expect(contrast(color, backgroundColor)).toBeGreaterThanOrEqual(4.5);
      });
  });
}
