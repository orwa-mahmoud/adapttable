import { expect } from "@playwright/test";

import { rowCheckbox, rows } from "../kit";
import { BODY, type ClipStep, ENGLISH } from "./step";

/** How many updates the clip applies. */
const UPDATES = 3;

/** A window that holds the table and the live feed under or over it. */
const VIEWPORT = { width: 960, height: 1000 };

/**
 * Apply live updates one at a time: a row moves, its changed cell flashes,
 * and the selected row stays selected. The page opens paused, so each update
 * is the reader's own click and the clip is the same every time.
 */
export const realtime: ClipStep = {
  crop: BODY,
  query: `${ENGLISH}&live=off`,
  viewport: VIEWPORT,
  async play(stage) {
    const { page } = stage;
    const feed = page.getByTestId("realtime-feed");
    const apply = feed.getByRole("button", {
      name: "Apply next update",
      exact: true,
    });
    const selected = rows(stage).filter({
      has: page.getByRole("checkbox", { checked: true }),
    });
    await stage.show(feed);
    await stage.hold(600);

    await stage.step("select a row");
    await stage.pressOn(rowCheckbox(stage, 0));
    await expect(selected).toHaveCount(1);
    await stage.hold(500);

    for (let update = 1; update <= UPDATES; update++) {
      await stage.step(`apply update ${String(update)}`);
      await stage.click(apply);
      await expect(feed.locator("li")).toHaveCount(update);
      await expect(stage.demo.locator("[data-flash]")).not.toHaveCount(0);
      await expect(selected).toHaveCount(1);
      if (update === UPDATES - 1) stage.mark("poster");
      await stage.hold(1400);
    }
  },
};
