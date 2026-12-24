import { expect, type Page, test } from "@playwright/test";

import { builtAdapters, pathOf } from "../apps/showcase/matrix.mjs";

/**
 * A value starts under its heading, in every kit: the button that opens an
 * editor and the one that sorts add no space of their own.
 */

const KITS = (["react", "angular", "vue"] as const).flatMap((framework) =>
  builtAdapters(framework).map((kit) => ({
    name: `${framework}/${kit.key}`,
    path: `${framework === "vue" ? "/vue" : ""}/${pathOf(kit)}/editing/?locale=en`,
  }))
);

/** Columns whose cells are plain text: one that sorts and one that does not. */
const COLUMNS = ["Email", "Budget"];

/** What a glyph's own side bearing and a border may add, in pixels. */
const TOLERANCE = 4;

/** How far the first row's text starts from its heading's, in pixels. */
const offsetOf = (page: Page, name: string): Promise<number> =>
  page
    .locator(".mx-demo")
    .first()
    .evaluate((demo, column) => {
      const start = (cell: Element): number => {
        const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          if (!node.textContent?.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          const box = range.getBoundingClientRect();
          // Text for a screen reader alone is clipped to a pixel.
          if (box.width > 1) return box.left;
        }
        throw new Error(`${column} has a cell with no text`);
      };
      const heads = [...demo.querySelectorAll("thead tr:last-child th")];
      const at = heads.findIndex((head) => head.textContent?.includes(column));
      const cell = demo
        .querySelector('[data-adapttable-part="edit-cell-activate"]')!
        .closest("tr")!.children[at]!;
      return Math.round(start(cell) - start(heads[at]!));
    }, name);

for (const kit of KITS) {
  test(`${kit.name}: a value to edit starts under its heading`, async ({
    page,
  }) => {
    await page.goto(kit.path);
    await expect(
      page.locator('[data-adapttable-part="edit-cell-activate"]').first()
    ).toBeVisible();
    for (const column of COLUMNS)
      await expect
        .poll(async () => Math.abs(await offsetOf(page, column)), {
          message: column,
        })
        .toBeLessThanOrEqual(TOLERANCE);
  });
}
