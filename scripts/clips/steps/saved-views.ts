import { expect, type Locator } from "@playwright/test";

import { rows, searchBox } from "../kit";
import type { Stage } from "../stage";
import { BODY, type ClipStep, ENGLISH } from "./step";

/** The name the clip saves its view under. */
const VIEW = "Sefa only";

/** The field a view is named in. */
function nameField(stage: Stage): Locator {
  if (stage.kit.framework === "angular") {
    return stage.surfacePart("views-input").first();
  }
  return stage.surfacePart("views-panel").getByRole("textbox").first();
}

/** The saved view, in the open menu. NG-ZORRO lists views as plain buttons. */
function savedView(stage: Stage): Locator {
  if (stage.kit.key === "ng-zorro") {
    return stage
      .surfacePart("views-panel")
      .getByRole("button", { name: VIEW, exact: true })
      .first();
  }
  return stage.surfacePart("views-item").filter({ hasText: VIEW }).first();
}

/** Save a search as a view, clear the search, bring the view back. */
export const savedViews: ClipStep = {
  crop: BODY,
  query: ENGLISH,
  async play(stage) {
    const search = searchBox(stage);
    const menu = stage.part("views-button").first();
    await stage.hold(600);

    await stage.step("search for one person");
    await stage.type(search, "Sefa Demir");
    await expect(rows(stage)).toHaveCount(1);
    await stage.hold(500);

    await stage.step("save the view");
    await stage.click(menu);
    await stage.show(stage.surfacePart("views-panel").first());
    await stage.type(nameField(stage), VIEW);
    if (stage.kit.framework === "angular") {
      await stage.click(stage.surfacePart("views-save").first());
    } else await stage.press("Enter");
    await expect(savedView(stage)).toBeVisible();
    await stage.hold(600);

    await stage.step("clear the search");
    await stage.page.keyboard.press("Escape");
    await search.press("ControlOrMeta+A");
    await search.press("Backspace");
    await expect(rows(stage)).not.toHaveCount(1);
    await stage.hold(700);

    await stage.step("open the saved view");
    if ((await savedView(stage).count()) === 0) await stage.click(menu);
    await stage.click(savedView(stage));
    await expect(rows(stage)).toHaveCount(1);
    stage.mark("poster");
    await stage.hold(1200);
  },
};
