import { expect } from "@playwright/test";

import { menuEntry, rowOf } from "../kit";
import { BODY, type ClipStep, ENGLISH } from "./step";

/** The record whose row is pinned. */
const PINNED_ROW = "313";

/**
 * Pin a row from its menu, scroll under it, add a row. The menu's Delete is
 * never chosen: most kits ask through the browser's own confirm box, which
 * is not part of the page's picture.
 */
export const rowsClip: ClipStep = {
  crop: BODY,
  query: ENGLISH,
  async play(stage) {
    await stage.hold(600);

    await stage.step("open a row's menu");
    const row = rowOf(stage, PINNED_ROW);
    await stage.click(stage.part("row-actions-trigger", row).first());
    const pin = menuEntry(stage, "Pin to top");
    await stage.show(pin);

    await stage.step("pin the row to the top");
    await stage.click(pin);
    await expect(stage.part("pinned-top").first()).toContainText(/\S/);
    stage.mark("poster");
    await stage.hold(900);

    await stage.step("scroll the table under the pinned row");
    await stage.wheel(stage.part("scroll-box").first(), 300);
    await stage.hold(700);

    await stage.step("add a row");
    await stage.click(stage.part("add-row").first());
    await expect(stage.demo).toContainText("New person");
    await stage.hold(1000);
  },
};
