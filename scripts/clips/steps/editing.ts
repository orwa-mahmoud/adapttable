import { expect, type Locator } from "@playwright/test";

import { partSelector, type Stage } from "../stage";
import { BODY, type ClipStep, ENGLISH } from "./step";

/**
 * What a reader double-clicks to edit the first row's cell of a column. Vue
 * and Angular draw an activation target inside the cell; in React it is the
 * cell itself. The first visible row is taken, because Ant Design draws a
 * row of no height above the real ones to measure the columns.
 */
function editTarget(stage: Stage, column: string): Locator {
  const row = stage.demo.locator("tbody tr").filter({ visible: true }).first();
  const cell = row.locator(`[data-column-key="${column}"]`).first();
  if (stage.kit.framework === "react") return cell;
  return cell.locator(partSelector("edit-cell-activate")).first();
}

/** Open a cell's editor, replace its value and commit it. */
async function edit(
  stage: Stage,
  column: string,
  value: string
): Promise<void> {
  await stage.doubleClick(editTarget(stage, column));
  await expect(
    stage.page
      .locator(partSelector("edit-cell-editor"))
      .filter({ visible: true })
  ).not.toHaveCount(0);
  // Some kits draw the editor first and hand it the focus a frame later.
  await expect(stage.page.locator("input:focus, textarea:focus")).toHaveCount(
    1
  );
  await stage.typeKeys(value, { replace: true });
  await stage.hold(250);
  await stage.press("Enter");
}

/** Edit a number and a name in place, then undo both. */
export const editing: ClipStep = {
  crop: BODY,
  query: ENGLISH,
  async play(stage) {
    await stage.hold(600);

    await stage.step("edit a budget");
    stage.mark("tour");
    await edit(stage, "budget", "12345");
    await expect(stage.demo).toContainText("$12,345");
    await stage.hold(700);

    await stage.step("edit a name");
    await edit(stage, "person", "Ada King");
    await expect(stage.demo).toContainText("Ada King");
    stage.mark("poster");
    await stage.hold(800);

    await stage.step("undo both edits");
    const undo = stage.part("undo-button").first();
    await stage.click(undo);
    await stage.hold(450);
    await stage.click(undo);
    await expect(stage.demo).not.toContainText("$12,345");
    await expect(stage.demo).not.toContainText("Ada King");
    await stage.hold(900);
  },
};
