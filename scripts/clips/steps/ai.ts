import { expect, type Locator } from "@playwright/test";

import { AI_QUESTIONS, SCRIPTED_QUESTIONS } from "../answers.mjs";
import { partSelector, type Stage } from "../stage";
import { type ClipStep, ENGLISH } from "./step";

/**
 * The window of the AI clip. The assistant floats at the window's bottom end,
 * so the window is as low as lets it stand over the end of the table: the
 * rows and the salaries it changes stay in view beside it.
 */
const VIEWPORT = { width: 1200, height: 660 };

/** The person whose salary the clip changes, and what it becomes. */
const PERSON = "Priya Nair";
const RAISED = "$185k";

/**
 * How long an answer may take: a replayed or scripted one arrives at once,
 * a model that is asked while its answers are saved takes its own time.
 */
const answerWait = (stage: Stage): { timeout: number } => ({
  timeout: stage.ai.mode === "record" ? 180_000 : 20_000,
});

/** The row or the card of one person. */
const staffRow = (stage: Stage, person: string): Locator =>
  stage.demo
    .locator(`${partSelector("row")}, ${partSelector("card")}`)
    .filter({ hasText: person })
    .first();

/** Type a request to the assistant and send it. */
async function ask(stage: Stage, text: string): Promise<void> {
  await stage.type(stage.surfacePart("assistant-input").first(), text);
  await stage.hold(250);
  await stage.press("Enter");
}

/**
 * Ask the assistant to change the view, then to change a value, and approve
 * the change it proposes.
 */
export const ai: ClipStep = {
  crop: ".ai-demo__stage",
  query: ENGLISH,
  viewport: VIEWPORT,
  maxHeight: VIEWPORT.height,
  async prepare(stage) {
    if (stage.ai.mode === "scripted") return;
    if (!stage.aiEndpoint) {
      throw new Error("The AI clip has no backend address to connect to");
    }
    // What a reader with a backend of their own does, before the clip starts.
    const { page } = stage;
    const connected = page.getByTestId("ai-demo-try-real");
    await connected.click();
    const dialog = page.getByRole("dialog", { name: "Connect a backend" });
    await expect(dialog).toBeVisible();
    await dialog
      .getByLabel("Your endpoint", { exact: true })
      .fill(stage.aiEndpoint);
    await dialog.getByRole("button", { name: "Connect", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(connected).toHaveText("Connected");
  },
  async play(stage) {
    const { page } = stage;
    const questions =
      stage.ai.mode === "scripted" ? SCRIPTED_QUESTIONS : AI_QUESTIONS;
    await stage.hold(700);

    await stage.step("open the assistant");
    const surface = stage.surfacePart("assistant-surface").first();
    if ((await surface.count()) === 0) {
      await stage.click(stage.surfacePart("assistant-launcher").first());
    }
    await stage.show(surface);

    await stage.step("ask for another view");
    await ask(stage, questions.view);
    await expect(
      page.getByRole("columnheader").filter({ hasText: "Salary" }).first()
    ).toHaveAttribute("aria-sort", "descending", answerWait(stage));
    await stage.hold(1300);

    await stage.step("ask for a change");
    await ask(stage, questions.edit);
    const approval = stage.surfacePart("assistant-approval").first();
    await expect(approval).toContainText("185", answerWait(stage));
    // Inside the assistant, which is in the crop already.
    await stage.settle(approval);
    await stage.hold(1000);

    await stage.step("approve the change");
    await stage.click(stage.surfacePart("agent-approval-approve").first());
    await expect(staffRow(stage, PERSON)).toContainText(RAISED);
    stage.mark("poster");
    await stage.hold(1500);
  },
};
