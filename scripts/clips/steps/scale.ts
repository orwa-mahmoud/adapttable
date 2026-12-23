import { scroller } from "../kit";
import { BODY, type ClipStep, ENGLISH } from "./step";

/** The height the table scrolls inside, so the page itself stands still. */
const MAX_HEIGHT = 480;

/** How long the jump to the last rows takes, in milliseconds. */
const JUMP_MS = 1500;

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
