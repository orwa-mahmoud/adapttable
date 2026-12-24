import { expect } from "@playwright/test";

import { scroller } from "../kit";
import { BODY, type ClipStep, ENGLISH } from "./step";

/** The height the table scrolls inside, so the page itself stands still. */
const MAX_HEIGHT = 480;

/** How long the jump to the last rows takes, in milliseconds. */
const JUMP_MS = 1500;

/** Where across the table a drawn row is looked for, as parts of its width. */
const LOOK_AT = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];

/** The tallest a cell is, in CSS pixels. What is taller holds many rows. */
const CELL_MAX = 200;

/** In the page: whether a cell with text in it is drawn in an element's middle. */
function drawsRows(
  element: Element,
  { across, tallest }: { across: number[]; tallest: number }
): boolean {
  const box = element.getBoundingClientRect();
  return across.some((part) => {
    const hit = document.elementFromPoint(
      box.x + box.width * part,
      box.y + box.height / 2
    );
    return (
      hit !== null &&
      element.contains(hit) &&
      hit.clientHeight < tallest &&
      (hit.textContent ?? "").trim() !== ""
    );
  });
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
    // The rows of a windowed table are drawn after the scroll: the last ones
    // must be there, and not the empty space they are drawn into.
    await expect
      .poll(
        () => box.evaluate(drawsRows, { across: LOOK_AT, tallest: CELL_MAX }),
        { message: "no row is drawn at the end of the table" }
      )
      .toBe(true);
    // The picture follows the page by a few frames.
    await stage.hold(400);
    stage.mark("poster");
    await stage.hold(1000);
  },
};
