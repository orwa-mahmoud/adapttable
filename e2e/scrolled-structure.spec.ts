import { readFileSync } from "node:fs";

import { expect, type Page, test } from "@playwright/test";

import { builtAdapters } from "../apps/showcase/matrix.mjs";
import { ANGULAR_KITS } from "./angular-kit";
import { configureFeatureLab } from "./feature-lab";

/**
 * Groups and trees further down than the first screen: a windowed grouped
 * table scrolls to its very last row, and a key pressed in a scrolled tree
 * acts on the row the reader sees.
 */

/** Everyone in the live demo, by id. */
const EVERYONE = (
  JSON.parse(
    readFileSync(
      new URL("../apps/showcase/src/people.json", import.meta.url),
      "utf8"
    )
  ) as { readonly id: string }[]
)
  .map((person) => person.id)
  .sort();

const table = (page: Page) =>
  page.locator('[data-adapttable-part="root"]').first();

/** One turn of the wheel, in px: less than a screen, so no row is skipped. */
const TURN = 300;
/** Turns enough for every row at any row height, and an end for a stuck one. */
const TURNS = 80;

/** The ids of the rows or cards drawn while the wheel turns to the end. */
async function rowsMetWhileScrolling(page: Page): Promise<Set<string>> {
  const root = table(page);
  const rows = root.locator("[data-row-id]");
  await expect(rows.first()).toBeVisible();
  await rows.first().hover();
  const met = new Set<string>();
  for (let turn = 0; turn < TURNS && met.size < EVERYONE.length; turn += 1) {
    const ids = await rows.evaluateAll((elements) =>
      elements
        .filter((element) => {
          // In sight, not only in the page: the box around the rows clips.
          const { left, top, width, height } = element.getBoundingClientRect();
          const at = document.elementFromPoint(
            left + Math.min(width, innerWidth) / 2,
            top + height / 2
          );
          return at !== null && element.contains(at);
        })
        .map((element) => element.getAttribute("data-row-id") ?? "")
    );
    for (const id of ids) met.add(id);
    await page.mouse.wheel(0, TURN);
    // The window follows the scroll on the next frames.
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve))
        )
    );
  }
  return met;
}

for (const { screen, viewport } of [
  { screen: "desktop", viewport: { width: 1280, height: 900 } },
  { screen: "phone", viewport: { width: 390, height: 844 } },
] as const) {
  test(`antd: a windowed grouped table scrolls to its last group on a ${screen}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/?kit=antd&live.groupBy=team&locale=en");
    await expect(
      table(page).locator('[data-adapttable-part="group-label"]').first()
    ).toBeVisible();
    const met = await rowsMetWhileScrolling(page);
    expect([...met].sort()).toEqual(EVERYONE);
  });
}

/** Open the branches in sight, from the top down. */
async function openEveryBranch(page: Page): Promise<void> {
  const closed = table(page).locator(
    '[data-row-id]:has([data-adapttable-part="tree-toggle"][aria-expanded="false"])'
  );
  await expect(closed.first()).toBeVisible();
  for (let branch = 0; branch < EVERYONE.length; branch += 1) {
    if ((await closed.count()) === 0) return;
    const id = await closed.first().getAttribute("data-row-id");
    const toggle = table(page).locator(
      `[data-row-id="${id!}"] [data-adapttable-part="tree-toggle"]`
    );
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
  }
}

/** Enter on a value of the last row in sight opens that row's own editor. */
async function expectEnterEditsTheRowInSight(page: Page): Promise<void> {
  const values = table(page).locator(
    '[data-row-id] [data-adapttable-part="edit-cell-activate"]'
  );
  const value = values.last();
  await value.scrollIntoViewIfNeeded();
  // Scrolling may draw further rows; what is last now stays on screen.
  const id = await value.evaluate((element) =>
    element.closest("[data-row-id]")?.getAttribute("data-row-id")
  );
  expect(id).toBeTruthy();
  const row = table(page).locator(`[data-row-id="${id!}"]`);
  // Focused, not clicked: some demos open the editor on one click, and Enter
  // would then save it.
  await row
    .locator('[data-adapttable-part="edit-cell-activate"]')
    .first()
    .press("Enter");
  const editor = page.locator('[data-adapttable-part="edit-cell-editor"]');
  await expect(editor.first()).toBeVisible();
  expect(
    await editor
      .first()
      .evaluate((element) =>
        element.closest("[data-row-id]")?.getAttribute("data-row-id")
      )
  ).toBe(id);
}

for (const kit of ANGULAR_KITS) {
  test(`angular/${kit.key}: Enter in a scrolled, windowed tree edits the row in sight`, async ({
    page,
  }) => {
    // Shorter than the open tree, so the window has drawn only some of it.
    await page.setViewportSize({ width: 1280, height: 600 });
    await page.goto(
      `/angular-all-options/?kit=${kit.key}&structure=tree&virtualize=on` +
        "&pagination=infinite&editing-mode=cell&navigation=on&locale=en"
    );
    await openEveryBranch(page);
    await expectEnterEditsTheRowInSight(page);
  });
}

for (const kit of builtAdapters("react")) {
  test(`react/${kit.key}: Enter in a scrolled tree edits the row in sight`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 600 });
    await page.goto(`/all-options/?kit=${kit.key}&live=off&locale=en`);
    await configureFeatureLab(page, "row structure", "Tree");
    await configureFeatureLab(page, "editing mode", "Cell");
    await openEveryBranch(page);
    await expectEnterEditsTheRowInSight(page);
  });
}
