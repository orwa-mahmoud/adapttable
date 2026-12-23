import { expect } from "@playwright/test";

import { checkboxOf, rows } from "../kit";
import { pulsePointer } from "../pointer";
import { partSelector } from "../stage";
import { type ClipStep, DEMO, ENGLISH } from "./step";

/**
 * Walk the grid with the arrow keys and select a column, while the page
 * lists every announcement a screen reader hears.
 */
export const accessibility: ClipStep = {
  crop: DEMO,
  query: ENGLISH,
  async play(stage) {
    const { page } = stage;
    const cells = rows(stage).first().locator(partSelector("cell"));
    await stage.show(page.getByTestId("announcements"));
    await stage.hold(600);

    await stage.step("focus the first cell");
    await stage.glide(cells.first());
    await cells.first().focus();
    await pulsePointer(page);
    await stage.hold(400);

    await stage.step("walk the cells with the arrow keys");
    await stage.press("ArrowRight", "→");
    await expect(cells.nth(1)).toBeFocused();
    await stage.hold(450);
    await stage.press("ArrowDown", "↓");
    await stage.hold(450);
    await stage.press("ArrowDown", "↓");
    await stage.hold(600);

    await stage.step("select a column");
    await stage.pressOn(checkboxOf(stage, stage.part("column-select").first()));
    await expect(stage.demo.locator("[data-cell-selected]")).not.toHaveCount(0);
    stage.mark("poster");
    await stage.hold(1400);
  },
};
