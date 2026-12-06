import { expect, type Page, test } from "@playwright/test";

/**
 * One browser case per binding: a table that declares only text specs draws
 * the text field, narrows the rows and shows the chip.
 */
const PAGES = [
  { framework: "React", path: "/declared-filters/" },
  { framework: "Vue", path: "/vue-declared-filters/" },
  { framework: "Angular", path: "/angular-declared-filters/" },
];

async function rowIds(page: Page): Promise<string[]> {
  return page
    .locator("[data-row-id]")
    .evaluateAll((rows) =>
      rows.map((row) => row.getAttribute("data-row-id") ?? "")
    );
}

for (const { framework, path } of PAGES) {
  test(`${framework} declared text filters narrow the rows and show a chip`, async ({
    page,
  }) => {
    await page.goto(path);
    await expect(page.locator("[data-row-id]")).toHaveCount(2);
    await page.getByRole("button", { name: /filters/i }).click();
    await page.locator("[data-adapttable-part='filter-input']").fill("Ada");
    await expect.poll(() => rowIds(page)).toEqual(["1"]);
    await expect(
      page.locator("[data-adapttable-part='chip']").filter({ hasText: "Ada" })
    ).toBeVisible();
  });
}
