import { expect } from "@playwright/test";

import type { Stage } from "../stage";
import { type ClipStep, DEMO, ENGLISH } from "./step";

/** Name a formula, write it, add it as a column. */
async function addFormula(
  stage: Stage,
  name: string,
  formula: string
): Promise<void> {
  const { page } = stage;
  await stage.type(page.getByTestId("formula-name"), name, { replace: true });
  await stage.type(page.getByTestId("formula-text"), formula, {
    replace: true,
  });
  await stage.click(page.getByTestId("formula-add"));
  await expect(page.getByTestId("formula-columns")).toContainText(
    `${name}: ${formula}`
  );
}

/** Add a computed column, then one whose formula fails in every row. */
export const formulas: ClipStep = {
  crop: DEMO,
  query: ENGLISH,
  async play(stage) {
    await stage.hold(600);

    await stage.step("add a computed column");
    await addFormula(stage, "Doubled", "=budget * 2");
    stage.mark("poster");
    await stage.hold(1300);

    await stage.step("add a formula that divides by zero");
    await addFormula(stage, "Broken", "=budget / 0");
    await expect(stage.demo).toContainText("#DIV/0!");
    await stage.hold(1300);
  },
};
