import { expect, type Locator } from "@playwright/test";

import { rows, searchBox } from "../kit";
import type { Stage } from "../stage";
import { BODY, type ClipStep, ENGLISH } from "./step";

/** The person the clip searches for. */
const PERSON = "Sefa Demir";

/** The name the clip saves its view under. */
const VIEW = "Sefa only";

/** The saved view, in the open menu. */
const savedView = (stage: Stage): Locator =>
  stage.surfacePart("views-item").filter({ hasText: VIEW }).first();

/** Save a search as a view, clear the search, bring the view back. */
export const savedViews: ClipStep = {
  crop: BODY,
  query: ENGLISH,
  async play(stage) {
    const search = searchBox(stage);
    const button = stage.part("views-button").first();
    const menu = stage.surfacePart("views-panel").first();
    const name = menu.getByRole("textbox").first();
    await stage.hold(600);

    await stage.step("search for one person");
    await stage.type(search, PERSON);
    await expect(rows(stage)).toHaveCount(1);
    await stage.hold(500);

    await stage.step("save the view");
    await stage.click(button);
    await stage.show(menu);
    await stage.type(name, VIEW);
    await stage.click(stage.surfacePart("views-save").first());
    await expect(savedView(stage)).toBeVisible();
    await stage.hold(600);

    await stage.step("close the menu");
    // Saving empties the field, and Escape in an empty field closes the menu.
    await name.focus();
    await stage.press("Escape", "Esc");
    await expect(menu).toBeHidden();

    await stage.step("clear the search");
    await search.press("ControlOrMeta+A");
    await search.press("Backspace");
    await expect(rows(stage)).not.toHaveCount(1);
    await stage.hold(700);

    await stage.step("open the saved view");
    await stage.click(button);
    await stage.show(menu);
    await stage.click(savedView(stage));
    await expect(menu).toBeHidden();
    await expect(search).toHaveValue(PERSON);
    await expect(rows(stage)).toHaveCount(1);
    stage.mark("poster");
    await stage.hold(1200);
  },
};
