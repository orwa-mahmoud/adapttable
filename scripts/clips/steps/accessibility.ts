import { expect, type Locator } from "@playwright/test";

import { checkboxOf, rows } from "../kit";
import { pulsePointer } from "../pointer";
import { partSelector } from "../stage";
import { type ClipStep, DEMO, ENGLISH } from "./step";

/** A window that holds the table and the list of announcements under it. */
const VIEWPORT = { width: 960, height: 1000 };

/**
 * Walk the grid with the arrow keys and select a column, while the page
 * lists every announcement a screen reader hears.
 */
export const accessibility: ClipStep = {
  crop: DEMO,
  query: ENGLISH,
  viewport: VIEWPORT,
  async play(stage) {
    const { page } = stage;
    const cellAt = (row: number, column: number): Locator =>
      rows(stage).nth(row).locator(partSelector("cell")).nth(column);
    const announcements = page.getByTestId("announcements");
    await stage.show(announcements);
    await stage.hold(600);

    await stage.step("focus the first cell");
    await stage.glide(cellAt(0, 0));
    await cellAt(0, 0).focus();
    await pulsePointer(page);
    await stage.hold(400);

    await stage.step("walk the cells with the arrow keys");
    await stage.press("ArrowRight", "→");
    await expect(cellAt(0, 1)).toBeFocused();
    await stage.hold(450);
    await stage.press("ArrowDown", "↓");
    await expect(cellAt(1, 1)).toBeFocused();
    await stage.hold(450);
    await stage.press("ArrowDown", "↓");
    await expect(cellAt(2, 1)).toBeFocused();
    await stage.hold(600);

    await stage.step("select a column");
    await stage.pressOn(checkboxOf(stage, stage.part("column-select").first()));
    await expect(stage.demo.locator("[data-cell-selected]")).not.toHaveCount(0);
    await expect(announcements.locator("li")).not.toHaveCount(0);
    stage.mark("poster");
    await stage.hold(1400);
  },
};
