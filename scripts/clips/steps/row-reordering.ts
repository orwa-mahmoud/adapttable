import { expect } from "@playwright/test";

import type { Stage } from "../stage";
import { BODY, type ClipStep, ENGLISH } from "./step";

/** The ids of the rows, from the top. */
const order = (stage: Stage): Promise<(string | null)[]> =>
  stage.demo
    .locator("[data-row-id]")
    .evaluateAll((elements) => [
      ...new Set(
        elements.map((element) => element.getAttribute("data-row-id"))
      ),
    ]);

/**
 * Move the first row two places down from the keyboard. A pointer drag
 * leaves no picture in a page recording, because the browser draws the
 * dragged row itself; the keyboard move shows the row walking.
 */
export const rowReordering: ClipStep = {
  crop: BODY,
  query: ENGLISH,
  async play(stage) {
    const { page } = stage;
    await stage.hold(600);

    await stage.step("pick the first row up");
    const handle = stage.part("row-reorder-handle").first();
    const [first] = await order(stage);
    await stage.glide(handle);
    await handle.focus();
    await stage.press("Space");
    await expect(
      stage
        .part("row-reorder-handle")
        .and(page.locator('[aria-pressed="true"]'))
    ).toHaveCount(1);
    await stage.hold(400);

    await stage.step("move it two rows down");
    await stage.press("ArrowDown", "↓");
    await stage.hold(500);
    await stage.press("ArrowDown", "↓");
    await stage.hold(500);

    await stage.step("drop it");
    await stage.press("Space");
    await expect
      .poll(async () => (await order(stage))[2], {
        message: "the first row is not the third one now",
      })
      .toBe(first);
    stage.mark("poster");
    await stage.hold(1200);
  },
};
