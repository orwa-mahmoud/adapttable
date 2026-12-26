import { expect } from "@playwright/test";

import { getLabels } from "../../../packages/shared/i18n/src/catalog";
import { button, filtersSurface } from "../kit";
import { BODY, type ClipStep } from "./step";

/** The language the page opens in. */
const LOCALE = "ar";

/**
 * The page opens in Arabic, right to left: the filter surface opens
 * mirrored, and a sorted column's arrow sits on the reading side.
 */
export const rtl: ClipStep = {
  crop: BODY,
  // No locale and no direction: the page's own are the point of the clip.
  query: "theme=light",
  async play(stage) {
    const labels = getLabels(LOCALE);
    await stage.hold(1200);

    await stage.step("open the filters");
    await stage.click(button(stage, labels.filters));
    const surface = filtersSurface(stage, labels.filters);
    await stage.show(surface);
    stage.mark("poster");
    await stage.hold(1100);

    await stage.step("close the filters");
    await stage.press("Escape", "Esc");
    await expect(surface).toBeHidden();
    await stage.hold(400);

    await stage.step("sort a column");
    const sort = stage.part("sort-button");
    const target =
      (await sort.count()) > 0
        ? sort.first()
        : stage.demo.getByRole("columnheader").filter({ visible: true }).nth(1);
    await stage.click(target);
    await expect(
      stage.demo
        .locator('[aria-sort="ascending"], [aria-sort="descending"]')
        .filter({ visible: true })
    ).not.toHaveCount(0);
    await stage.hold(1300);
  },
};
