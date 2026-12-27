import { expect } from "@playwright/test";

import { button } from "../kit";
import { partSelector } from "../stage";
import { type ClipStep, DEMO, ENGLISH } from "./step";

/**
 * The demo's server job reports progress every half second for nine
 * seconds. The clip shows its start and its end at their real pace and
 * skips this much of the middle, in milliseconds.
 */
const SKIPPED_MS = 4500;

/**
 * Export through a server job, whose progress the page shows. A direct
 * download leaves nothing on the page to see.
 */
export const exportClip: ClipStep = {
  crop: DEMO,
  query: ENGLISH,
  async prepare(stage) {
    // The page's own control, set before the recording starts.
    await stage.page
      .getByRole("button", { name: "Server job", exact: true })
      .first()
      .click();
    // The job's timer runs on a clock the clip can move forward.
    await stage.page.clock.install();
  },
  async play(stage) {
    await stage.hold(600);

    await stage.step("start the export");
    await stage.click(
      stage.part("export-csv-button").or(button(stage, "Export CSV")).first()
    );
    const progress = stage.page
      .locator(partSelector("export-progress-surface"))
      .filter({ visible: true })
      .first();
    await stage.show(progress);
    await stage.hold(1500);

    await stage.step("let the job run");
    // Every report of the skipped time arrives, not the last one alone.
    await stage.page.clock.runFor(SKIPPED_MS);
    stage.mark("poster");
    await expect(
      progress.locator(partSelector("export-progress-download")).first()
    ).toBeVisible();
    await stage.hold(1500);
  },
};
