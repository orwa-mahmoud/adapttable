import type { Locator } from "@playwright/test";

import type { Stage } from "../stage";
import { BODY, type ClipStep, ENGLISH } from "./step";

/** A group's fold button. The header is drawn again after every fold. */
const toggle = (stage: Stage, index: number): Locator =>
  stage.part("column-group-toggle").nth(index);

/** Fold the three column groups one by one, then open the first again. */
export const columnGroups: ClipStep = {
  crop: BODY,
  query: ENGLISH,
  async play(stage) {
    await stage.hold(700);

    await stage.step("fold the first group");
    await stage.click(toggle(stage, 0));
    await stage.hold(600);

    await stage.step("fold the second group");
    await stage.click(toggle(stage, 1));
    await stage.hold(600);

    await stage.step("fold the third group");
    await stage.click(toggle(stage, 2));
    stage.mark("poster");
    await stage.hold(1000);

    await stage.step("open the first group");
    await stage.click(toggle(stage, 0));
    await stage.hold(900);
  },
};
