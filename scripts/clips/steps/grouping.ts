import { expect } from "@playwright/test";

import { toggle } from "../kit";
import { BODY, type ClipStep, ENGLISH } from "./step";

/**
 * Fold a group and open it, then swap the order of the grouped columns from
 * the keyboard, which works the same in every kit; dragging a header onto
 * the grouping strip does not.
 */
export const grouping: ClipStep = {
  crop: BODY,
  query: ENGLISH,
  async play(stage) {
    const first = stage.part("group-toggle").first();
    await stage.hold(600);

    await stage.step("fold the first group");
    stage.mark("tour");
    await toggle(stage, first, false);
    await stage.hold(800);

    await stage.step("open it again");
    await toggle(stage, first, true);
    await stage.hold(500);

    await stage.step("swap the grouped columns");
    const handle = stage.part("grouping-chip-handle").first();
    await stage.glide(handle);
    await handle.focus();
    await expect(handle).toBeFocused();
    // A fold button is named after its group, so another order names another.
    const name = (await first.getAttribute("aria-label")) ?? "";
    await stage.press("ArrowRight", "→");
    await expect(first).not.toHaveAttribute("aria-label", name);
    stage.mark("poster");
    await stage.hold(1400);
  },
};
