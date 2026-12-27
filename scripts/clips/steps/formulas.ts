import { expect } from "@playwright/test";

import type { Stage } from "../stage";
import { type ClipStep, DEMO, ENGLISH } from "./step";

/** The tallest crop: the formula bar with the table under it. */
const MAX_HEIGHT = 760;

/**
 * Name a formula, write it, add it as a column, and scroll the table to the
 * column. The page takes the column's key from its name.
 */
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
  await stage.reveal(
    stage.demo
      .locator(`thead [data-column-key="${name}"]`)
      .filter({ visible: true })
      .first()
  );
}

/** Add a computed column, then one whose formula fails in every row. */
export const formulas: ClipStep = {
  crop: DEMO,
  query: ENGLISH,
  maxHeight: MAX_HEIGHT,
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
