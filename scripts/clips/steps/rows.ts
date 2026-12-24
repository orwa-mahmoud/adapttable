import { expect } from "@playwright/test";

import { menuEntry, menuOf, rowOf, scroller } from "../kit";
import { BODY, type ClipStep, ENGLISH } from "./step";

/** The record whose row is pinned. */
const PINNED_ROW = "313";

/** Wide enough for every column, so opening a menu scrolls nothing sideways. */
const VIEWPORT = { width: 1200, height: 900 };

/** How far the table is scrolled down and back, in CSS pixels. */
const SCROLL_BY = 300;

/**
 * Pin a row from its menu, scroll under it, add a row. The menu's Delete is
 * never chosen: most kits ask through the browser's own confirm box, which
 * is not part of the page's picture.
 */
export const rowsClip: ClipStep = {
  crop: BODY,
  query: ENGLISH,
  viewport: VIEWPORT,
  async play(stage) {
    await stage.hold(600);

    await stage.step("open a row's menu");
    const row = rowOf(stage, PINNED_ROW);
    await stage.click(stage.part("row-actions-trigger", row).first());
    const pin = menuEntry(stage, "Pin to top");
    await stage.show(menuOf(pin));

    await stage.step("pin the row to the top");
    await stage.click(pin);
    await expect(stage.part("pinned-top").first()).toContainText(/\S/);
    stage.mark("poster");
    await stage.hold(900);

    await stage.step("scroll the table under the pinned row");
    const box = await scroller(stage);
    await stage.wheel(box, SCROLL_BY);
    await stage.seen(
      stage
        .part("pinned-top")
        .locator('[data-column-key="person"]')
        .filter({ visible: true })
        .first()
    );
    await stage.hold(700);

    await stage.step("scroll back to the first rows");
    await stage.wheel(box, -SCROLL_BY);
    await stage.hold(300);

    await stage.step("add a row");
    await stage.click(stage.part("add-row").first());
    // The new row is the first one under the pinned row.
    await stage.seen(
      stage.demo
        .getByText("New person", { exact: true })
        .filter({ visible: true })
        .first()
    );
    await stage.hold(1000);
  },
};
