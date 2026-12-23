/**
 * The Playwright side of `scripts/record-clips.mjs`: one test for each page
 * of the plan the command wrote. A test records its page and writes what it
 * found for the command to read; it fails when the page could not be
 * recorded, so Playwright's own list shows which.
 *
 * The file is named `.clip.ts` so the end-to-end suite, which takes `.spec`
 * and `.test` files, never runs it.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import { test } from "@playwright/test";

import { resultPath } from "./paths.mjs";
import { recordPlay } from "./recorder";
import type { RecordPlan } from "./types";

const planPath = process.env.CLIPS_PLAN;
if (!planPath) {
  throw new Error(
    "CLIPS_PLAN names no plan. Clips are recorded with: node scripts/record-clips.mjs"
  );
}
const plan = JSON.parse(readFileSync(planPath, "utf8")) as RecordPlan;

for (const play of plan.plays) {
  test(`${play.kit.id} ${play.feature}`, async ({ browser }, info) => {
    const result = await recordPlay(browser, play, plan, info.parallelIndex);
    const file = resultPath(plan.workDir, play.kit.id, play.feature);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, `${JSON.stringify(result, null, 2)}\n`);
    if (!result.ok) {
      throw new Error(
        `${play.kit.id} ${play.feature} was not recorded:\n${result.problems.join("\n")}`
      );
    }
  });
}
