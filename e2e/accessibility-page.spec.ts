import { expect, type Page, test } from "@playwright/test";

import {
  adapterByKey,
  builtAdapters,
  featureBySlug,
  fillTemplate,
} from "../apps/showcase/matrix.mjs";
import { gotoFromFeatureGrid } from "./nav";

/**
 * The /accessibility/ page: keyboard reach and what the table says.
 *
 * The page's whole claim is that announcements can be CHECKED rather than
 * taken on trust, so the transcript has to fill from real table activity. It
 * mirrors the live regions the table already renders — if the table announces
 * nothing, the transcript stays empty and this fails, which is the point.
 */

const KIT = builtAdapters()[0]!.key;
const ADAPTER = adapterByKey(KIT)!;
const FEATURE = featureBySlug("accessibility")!;
const copy = (text: string) => fillTemplate(text, ADAPTER);
const KITS = builtAdapters().map((adapter) => adapter.key);

const demo = (page: Page) => page.locator(".mx-demo");
const transcript = (page: Page) => page.getByTestId("announcements");

test("is reachable from the kit's feature grid", async ({ page }) => {
  await gotoFromFeatureGrid(page, "mantine", "Accessibility");
  await expect(page).toHaveURL(/\/accessibility\/$/);
  await expect(page.getByRole("grid").first()).toBeVisible();
});

test("answers the search phrase without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`/${KIT}/accessibility/`, { waitUntil: "domcontentloaded" });

  await expect(page).toHaveTitle(copy(FEATURE.title));
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    copy(FEATURE.description)
  );
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    copy(FEATURE.h1)
  );
  await expect(page.locator("main")).toContainText(
    copy(FEATURE.intro[0]!).slice(0, 60)
  );
  await expect(page.locator("main")).toContainText(ADAPTER.pkg);
  await context.close();
});

test("the grid takes arrow-key focus, and says where it went", async ({
  page,
}) => {
  await page.goto(`/${KIT}/accessibility/`);
  const grid = demo(page).getByRole("grid").first();
  await expect(grid).toBeVisible();
  await expect(transcript(page)).toContainText("Nothing yet");

  // A data cell, not the selection checkbox: WebKit never focuses a checkbox
  // on click, so a click there leaves focus on the body.
  await demo(page)
    .locator("tbody tr:visible td:not(:has(input[type=checkbox]))")
    .first()
    .click();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");

  await expect(transcript(page)).not.toContainText("Nothing yet");
  await expect(transcript(page).locator("li").first()).toBeVisible();
});

/**
 * Sorting rewrites the body with nothing visible to say it worked. jsdom can
 * show the region holds the right words; only a browser shows a real click on a
 * real header reaching it.
 */
for (const kit of KITS) {
  test(`${kit}: says what changed when a column is sorted`, async ({
    page,
  }) => {
    await page.goto(`/${kit}/accessibility/`);
    const root = demo(page).locator(`[data-adapter="${kit}"]`);
    const status = root
      .locator('[data-adapttable-part="table-status-announcer"]')
      .first();
    // Present before it has anything to say — a region that arrives with its
    // text is frequently missed entirely.
    await expect(status).toBeAttached();
    await expect(status).toHaveText("");

    await expect(transcript(page)).toContainText("Nothing yet");

    // Each kit puts the sort affordance somewhere else, and names it its own
    // way: most render a button labelled "Sort by: <column>", MUI a
    // `<span role="button">` named by the column text, and antd makes the header
    // cell itself the sorter with no inner control at all. The gesture that is
    // true in every kit is "activate the first sortable header".
    const header = root.locator('[data-adapttable-part="header-cell"]').first();
    const control = header.getByRole("button").first();
    if ((await control.count()) > 0) await control.click();
    else await header.click();

    // The kit renders its own header control, so what this proves per adapter is
    // that a real press on a real header reaches the region at all.
    await expect(status).toContainText("Sorted by");
    await expect(status).toContainText("ascending");
    await expect(transcript(page)).toContainText("Sorted by");
    await expect(transcript(page)).not.toContainText("Priya Nair");
    await page.screenshot({
      path: test.info().outputPath(`${kit}-sort-announcement.png`),
    });
  });
}

for (const kit of KITS) {
  test(`${kit}: exposes a grid with a focusable cell`, async ({ page }) => {
    await page.goto(`/${kit}/accessibility/`);
    const root = demo(page).locator(`[data-adapter="${kit}"]`);
    await expect(root.first()).toBeVisible();
    await expect(root.getByRole("grid").first()).toBeVisible();
    await expect(root.locator("tbody td[tabindex]").first()).toBeAttached();
  });
}

/**
 * Three live regions ship on every table — the focus announcer, the status
 * announcer, and the reorder announcer — and two of them speaking for one
 * gesture is heard as the same news twice. Sorting is the gesture that could
 * plausibly drive both: it rewrites the body AND can move focus.
 */
for (const kit of KITS) {
  test(`${kit}: only one live region speaks for a sort`, async ({ page }) => {
    await page.goto(`/${kit}/accessibility/`);
    const root = demo(page).locator(`[data-adapter="${kit}"]`);
    const status = root
      .locator('[data-adapttable-part="table-status-announcer"]')
      .first();
    await expect(status).toBeAttached();
    await expect(status).toHaveText("");

    const header = root.locator('[data-adapttable-part="header-cell"]').first();
    const control = header.getByRole("button").first();
    if ((await control.count()) > 0) await control.click();
    else await header.click();
    await expect(status).toContainText("Sorted by");

    // Scoped to the parts this library owns: antd wraps the table in its own
    // `ant-spin`, which carries `aria-live` of its own making.
    const speaking = await root
      .locator("[data-adapttable-part][aria-live]")
      .evaluateAll((nodes) =>
        nodes
          .filter((node) => (node.textContent ?? "").trim() !== "")
          .map((node) => node.getAttribute("data-adapttable-part"))
      );
    expect(speaking).toEqual(["table-status-announcer"]);
  });
}

/**
 * A sort leaves the status region holding its message while the cell region
 * speaks for every move. Reading both as new on every pass wrote the
 * transcript in a loop and froze the tab; each message appears once.
 */
const SETTLED_REGION_PAGES = [
  ...KITS.map((kit) => `/${kit}/accessibility/`),
  "/vue/unstyled/accessibility/",
  "/unstyled/accessibility/",
];
for (const path of SETTLED_REGION_PAGES) {
  test(`${path}: sorting then moving keeps the page responsive and lists each message once`, async ({
    page,
  }) => {
    await page.goto(path);
    const header = demo(page)
      .locator('[data-adapttable-part="header-cell"]')
      .first();
    const control = header.getByRole("button").first();
    if ((await control.count()) > 0) await control.click();
    else await header.click();
    console.log(
      "a11y-diag",
      path,
      await page.evaluate(() => {
        const cell = document.querySelector(
          '.mx-demo [data-adapttable-part="header-cell"]'
        );
        return JSON.stringify({
          cell: cell?.outerHTML.slice(0, 300),
          sort: [...document.querySelectorAll(".mx-demo [aria-sort]")].map(
            (node) => node.getAttribute("aria-sort")
          ),
          regions: [...document.querySelectorAll(".mx-demo [aria-live]")].map(
            (node) => (node.textContent ?? "").trim().slice(0, 60)
          ),
          locale: navigator.language,
        });
      })
    );
    await expect(transcript(page)).toContainText("Sorted by");

    await page.getByRole("gridcell").first().click();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    // A frozen main thread never answers; a live one answers at once.
    await expect
      .poll(() => page.evaluate(() => document.readyState), { timeout: 5000 })
      .toBe("complete");

    const lines = await transcript(page).locator("li").allTextContents();
    const sorted = lines.filter((line) => line.includes("Sorted by"));
    expect(sorted).toHaveLength(1);
  });
}
