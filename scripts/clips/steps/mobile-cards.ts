import { expect } from "@playwright/test";

import { checkboxOf, searchBox } from "../kit";
import { type ClipStep, ENGLISH } from "./step";

/** The window of the portrait clip. */
const VIEWPORT = { width: 960, height: 1000 };

/** Tick a card, find one person, show every card again. */
export const mobileCards: ClipStep = {
  crop: ".phone-frame",
  query: ENGLISH,
  viewport: VIEWPORT,
  maxHeight: VIEWPORT.height,
  async play(stage) {
    const cards = stage.part("card");
    await stage.hold(800);

    await stage.step("tick a card");
    const checkbox = checkboxOf(stage, cards.first());
    await stage.pressOn(checkbox);
    await expect(checkbox).toBeChecked();
    await stage.hold(700);

    await stage.step("search for one person");
    const search = searchBox(stage);
    await stage.type(search, "Priya Nair");
    await expect(cards).toHaveCount(1);
    // A search clears the selection, and some kits fade their tick out.
    await stage.hold(400);
    stage.mark("poster");
    await stage.hold(700);

    await stage.step("clear the search");
    await search.press("ControlOrMeta+A");
    await search.press("Backspace");
    await expect(cards).not.toHaveCount(1);
    await stage.hold(1000);
  },
};
