import type { Locator } from "@playwright/test";

import { toggle } from "../kit";
import type { Stage } from "../stage";
import { BODY, type ClipStep, ENGLISH } from "./step";

/** A group's fold button. The header is drawn again after every fold. */
const group = (stage: Stage, index: number): Locator =>
  stage.part("column-group-toggle").nth(index);

/** Fold the three column groups one by one, then open the first again. */
export const columnGroups: ClipStep = {
  crop: BODY,
  query: ENGLISH,
  async play(stage) {
    await stage.hold(700);

    await stage.step("fold the first group");
    await toggle(stage, group(stage, 0), false);
    await stage.hold(600);

    await stage.step("fold the second group");
    await toggle(stage, group(stage, 1), false);
    await stage.hold(600);

    await stage.step("fold the third group");
    await toggle(stage, group(stage, 2), false);
    stage.mark("poster");
    await stage.hold(1000);

    await stage.step("open the first group");
    await toggle(stage, group(stage, 0), true);
    await stage.hold(900);
  },
};
