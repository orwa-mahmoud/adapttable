import type { Locator } from "@playwright/test";

import { partSelector, type Stage } from "../stage";
import { BODY, type ClipStep, ENGLISH } from "./step";

/** The height the table scrolls inside, so the page itself stands still. */
const MAX_HEIGHT = 480;

/** How long the jump to the last rows takes, in milliseconds. */
const JUMP_MS = 1500;

/**
 * The element that scrolls the rows: the table's scroll box in most kits,
 * Ant Design's own body or virtual list in its kits.
 */
async function scroller(stage: Stage): Promise<Locator> {
  const candidates = stage.demo.locator(
    `${partSelector("scroll-box")}, .ant-table-body, .ant-table-tbody-virtual-holder`
  );
  const count = await candidates.count();
  for (let index = 0; index < count; index++) {
    const candidate = candidates.nth(index);
    const scrolls = await candidate.evaluate(
      (element) => element.scrollHeight > element.clientHeight + 1
    );
    if (scrolls) return candidate;
  }
  throw new Error("No element of the table scrolls its rows");
}

/** Scroll through fifty thousand rows, then jump to the last ones. */
export const scale: ClipStep = {
  crop: BODY,
  query: `${ENGLISH}&maxHeight=${String(MAX_HEIGHT)}`,
  async play(stage) {
    const box = await scroller(stage);
    await stage.hold(800);

    await stage.step("scroll down the rows");
    await stage.wheel(box, 60_000, 30);
    await stage.hold(600);

    await stage.step("jump to the last rows");
    await box.evaluate(
      (element, duration) =>
        new Promise<void>((resolve) => {
          const from = element.scrollTop;
          const started = performance.now();
          const tick = (time: number): void => {
            const t = Math.min((time - started) / duration, 1);
            const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
            // Read each time: the list grows as it loads more rows.
            const to = element.scrollHeight - element.clientHeight;
            element.scrollTop = from + (to - from) * eased;
            if (t < 1) requestAnimationFrame(tick);
            else resolve();
          };
          requestAnimationFrame(tick);
        }),
      stage.recording ? JUMP_MS : 1
    );
    stage.mark("poster");
    await stage.hold(1400);
  },
};
