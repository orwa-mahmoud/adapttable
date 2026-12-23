import { expect } from "@playwright/test";

import { partSelector } from "../stage";
import { BODY, type ClipStep, ENGLISH } from "./step";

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
    const confirmation = page
      .locator(partSelector("row-move-confirmation"))
      .filter({ visible: true });
    if ((await confirmation.count()) > 0) {
      await stage.show(confirmation.first());
      await stage.click(
        confirmation.first().getByRole("button", { name: "Move", exact: true })
      );
    }
    stage.mark("poster");
    await stage.hold(1200);
  },
};
