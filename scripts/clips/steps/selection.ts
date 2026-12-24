import { expect } from "@playwright/test";

import { changing, headerCheckbox, nextPage, rowCheckbox, rows } from "../kit";
import { BODY, type ClipStep, ENGLISH } from "./step";

/** Select rows on two pages, then act on all of them at once. */
export const selection: ClipStep = {
  crop: BODY,
  query: ENGLISH,
  async play(stage) {
    const bar = stage.part("bulk-bar").first();
    await stage.hold(500);

    await stage.step("select the first two rows");
    stage.mark("tour");
    await stage.pressOn(rowCheckbox(stage, 0));
    await stage.hold(250);
    await stage.pressOn(rowCheckbox(stage, 1));
    await expect(bar).toContainText("2 selected");
    await stage.hold(700);

    await stage.step("go to the next page");
    await changing(rows(stage).first(), "the page", () =>
      stage.click(nextPage(stage))
    );
    await stage.hold(500);

    await stage.step("select the whole page");
    const onPage = await rows(stage).count();
    await stage.pressOn(headerCheckbox(stage));
    await expect(bar).toContainText(`${String(2 + onPage)} selected`);
    stage.mark("poster");
    await stage.hold(800);

    await stage.step("archive the selected rows");
    await stage.click(
      bar.getByRole("button", { name: "Archive", exact: true })
    );
    await expect(stage.demo).toContainText("Archived");
    await stage.hold(1000);
  },
};
