import { toggle } from "../kit";
import { BODY, type ClipStep, ENGLISH } from "./step";

/** Open the tree two levels deep, then fold it from the root. */
export const tree: ClipStep = {
  crop: BODY,
  query: ENGLISH,
  async play(stage) {
    const toggles = stage.part("tree-toggle");
    await stage.hold(700);

    await stage.step("open the root");
    await toggle(stage, toggles.first(), true);
    await stage.hold(800);

    await stage.step("open a lead's reports");
    await toggle(stage, toggles.nth(1), true);
    stage.mark("poster");
    await stage.hold(1100);

    await stage.step("fold the root");
    await toggle(stage, toggles.first(), false);
    await stage.hold(900);
  },
};
