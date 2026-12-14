import { expect, type Page, test } from "@playwright/test";

import {
  PAGER_INVOICES,
  PAGER_PAGE_SIZE,
} from "../apps/showcase/src/hostPager";

/**
 * A paged table with `pager` off pages through the kit's own pager, drawn by
 * the page and fed through the table's link, in every framework.
 */
const PAGES = [
  { framework: "React", path: "/host-pager/" },
  { framework: "Vue", path: "/vue-host-pager/" },
  { framework: "Angular", path: "/angular-host-pager/" },
];

const LAST_PAGE = Math.ceil(PAGER_INVOICES.length / PAGER_PAGE_SIZE);

/** The invoice numbers the table shows, in order. */
async function shownNumbers(page: Page): Promise<string[]> {
  return page
    .locator("[data-row-id]")
    .evaluateAll((rows) =>
      rows.map((row) => row.querySelector("td")?.textContent?.trim() ?? "")
    );
}

function numbersOfPage(index: number, size = PAGER_PAGE_SIZE): string[] {
  return PAGER_INVOICES.slice((index - 1) * size, index * size).map(
    (invoice) => invoice.number
  );
}

for (const { framework, path } of PAGES) {
  test.describe(`${framework} host-drawn pager`, () => {
    test("the table draws no pager of its own and pages through the kit's pager", async ({
      page,
    }) => {
      await page.goto(path);
      const pager = page.getByTestId("host-pager");
      await expect(page.locator("[data-row-id]").first()).toBeVisible();

      // One pager on the page, and it is the one the page placed.
      await expect(page.locator('[data-adapttable-part="pager"]')).toHaveCount(
        1
      );
      await expect(pager.locator('[data-adapttable-part="pager"]')).toHaveCount(
        1
      );
      await expect.poll(() => shownNumbers(page)).toEqual(numbersOfPage(1));

      await pager.locator('[data-adapttable-part="page-next"]').click();
      await expect.poll(() => shownNumbers(page)).toEqual(numbersOfPage(2));

      // The page lives in the URL, as with the built-in pager.
      await page.reload();
      await expect.poll(() => shownNumbers(page)).toEqual(numbersOfPage(2));

      await pager
        .locator('[data-adapttable-part="page-number"]')
        .filter({ hasText: new RegExp(`^\\s*${String(LAST_PAGE)}\\s*$`) })
        .click();
      await expect
        .poll(() => shownNumbers(page))
        .toEqual(numbersOfPage(LAST_PAGE));
      await expect(
        pager.locator('[data-adapttable-part="page-next"]')
      ).toBeDisabled();
    });
  });
}

/** Every page button says where it goes, in every binding and kit pager. */
const NAMED_PAGER_PAGES = [
  ...PAGES.map(({ framework, path }) => ({ name: framework, path })),
  ...[
    "mantine",
    "mui",
    "chakra",
    "antd",
    "radix",
    "base-ui",
    "shadcn",
    "tailwind",
  ].map((kit) => ({ name: `React ${kit}`, path: `/${kit}/filtering/` })),
];
for (const { name, path } of NAMED_PAGER_PAGES) {
  test(`${name}: page buttons are named for the page they open`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(path);
    await expect(
      page.getByLabel("Go to page 2", { exact: true }).first()
    ).toBeVisible();
  });
}
