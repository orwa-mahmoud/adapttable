import { expect, type Locator, type Page, test } from "@playwright/test";

import { PAGER_BALANCE } from "../apps/showcase/src/hostPager";

/**
 * What a cell paints, in every framework: a raw negative number reads with
 * its minus first in a right-to-left table, and pinned columns that cannot
 * share the scroll box stand down instead of covering each other.
 */
const PAGES = [
  { framework: "React", path: "/host-pager/" },
  { framework: "Vue", path: "/vue-host-pager/" },
  { framework: "Angular", path: "/angular-host-pager/" },
];

/** Left edges of the minus sign and the first digit in a cell's text. */
async function minusAndDigitX(cell: Locator): Promise<[number, number]> {
  return cell.evaluate((element) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    let minus: number | undefined;
    let digit: number | undefined;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent ?? "";
      for (let index = 0; index < text.length; index++) {
        const range = document.createRange();
        range.setStart(node, index);
        range.setEnd(node, index + 1);
        const left = range.getBoundingClientRect().left;
        if (text[index] === "-") minus ??= left;
        if (/\d/.test(text[index] ?? "")) digit ??= left;
      }
    }
    if (minus === undefined || digit === undefined) {
      throw new Error(`no signed number in "${element.textContent ?? ""}"`);
    }
    return [minus, digit];
  });
}

function balanceHeader(page: Page): Locator {
  return page
    .getByRole("columnheader")
    .and(page.locator(`[data-column-key="${PAGER_BALANCE.key}"]`));
}

/** The body cells of the balance column whose number is negative. */
async function negativeBalanceCells(page: Page): Promise<Locator[]> {
  const index = await balanceHeader(page).evaluate((header) =>
    [...(header.parentElement?.children ?? [])].indexOf(header)
  );
  const cells = page.locator(`[data-row-id] > :nth-child(${index + 1})`);
  await expect(cells.first()).toBeVisible();
  const negative: Locator[] = [];
  for (const cell of await cells.all()) {
    if ((await cell.textContent())?.includes("-")) negative.push(cell);
  }
  return negative;
}

async function position(locator: Locator): Promise<string> {
  return locator.evaluate((element) => getComputedStyle(element).position);
}

for (const { framework, path } of PAGES) {
  test.describe(`${framework} cell paint`, () => {
    for (const dir of ["rtl", "ltr"] as const) {
      test(`a negative number reads minus first in a ${dir} table`, async ({
        page,
      }) => {
        await page.goto(`${path}?dir=${dir}`);
        await expect(page.locator("table").first()).toHaveAttribute("dir", dir);
        const cells = await negativeBalanceCells(page);
        expect(cells.length).toBeGreaterThan(0);
        for (const cell of cells) {
          const [minus, digit] = await minusAndDigitX(cell);
          expect(minus).toBeLessThan(digit);
        }
      });
    }

    test("pins that cannot share the box stand down, and return when it grows", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 800, height: 900 });
      await page.goto(`${path}?pin=wide`);
      const start = page
        .getByRole("columnheader")
        .and(page.locator('[data-column-key="number"]'));
      const end = balanceHeader(page);
      await expect(start).toBeVisible();
      await expect.poll(() => position(end)).not.toBe("sticky");
      expect(await position(start)).toBe("sticky");
      const [startBox, endBox] = [
        await start.boundingBox(),
        await end.boundingBox(),
      ];
      expect(startBox && endBox).toBeTruthy();
      if (startBox && endBox) {
        expect(
          startBox.x + startBox.width <= endBox.x ||
            endBox.x + endBox.width <= startBox.x
        ).toBe(true);
      }

      await page.setViewportSize({ width: 1600, height: 900 });
      await expect.poll(() => position(end)).toBe("sticky");
      expect(await position(start)).toBe("sticky");
    });
  });
}
