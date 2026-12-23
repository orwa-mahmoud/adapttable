import { rowCheckbox } from "../kit";
import { type ClipStep, DEMO, ENGLISH } from "./step";

/** How many updates the clip applies. */
const UPDATES = 3;

/**
 * Apply live updates one at a time: a row moves, its changed cell flashes,
 * and the selected row stays selected. The page opens paused, so each update
 * is the reader's own click and the clip is the same every time.
 */
export const realtime: ClipStep = {
  crop: DEMO,
  query: `${ENGLISH}&live=off`,
  async play(stage) {
    const apply = stage.page
      .getByRole("button", { name: "Apply next update", exact: true })
      .first();
    await stage.hold(600);

    await stage.step("select a row");
    await stage.pressOn(rowCheckbox(stage, 0));
    await stage.hold(500);

    for (let update = 1; update <= UPDATES; update++) {
      await stage.step(`apply update ${String(update)}`);
      await stage.click(apply);
      if (update === UPDATES - 1) stage.mark("poster");
      await stage.hold(1400);
    }
  },
};
