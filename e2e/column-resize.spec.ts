import { expect, type Locator, type Page, test } from "@playwright/test";

import { builtAdapters, pathOf } from "../apps/showcase/matrix.mjs";

/**
 * Dragging a column's edge, in every kit: the edge is wide enough to take
 * hold of, the column gets the width it is dragged to, and the column beside
 * it keeps its own.
 */

const KITS = (["react", "angular", "vue"] as const).flatMap((framework) =>
  builtAdapters(framework).map((kit) => ({
    name: `${framework}/${kit.key}`,
    path: `${framework === "vue" ? "/vue" : ""}/${pathOf(kit)}/columns/?locale=en`,
  }))
);

/** The least width of the edge a pointer can take hold of, in pixels. */
const HOLD = 8;

/** How far the edge is dragged, in pixels. */
const DRAG = 80;

/** What a table's layout may round away, in pixels. */
const ROUNDING = 4;

/**
 * The least of the drag a column must keep. A column whose text needs more
 * than its declared width takes the difference from the others.
 */
const KEPT = DRAG * 0.8;

const heading = (page: Page, name: string): Locator =>
  page
    .locator(".mx-demo thead th")
    .filter({ hasText: name })
    .filter({ visible: true })
    .first();

const widthOf = async (cell: Locator): Promise<number> =>
  (await cell.boundingBox())!.width;

/** The middle of the Person column's edge, and how many pixels of it answer. */
async function edgeOf(page: Page, header: Locator) {
  // Some kits draw the edge only under the pointer.
  await header.hover();
  const edge = header
    .locator('[data-adapttable-part="resize-handle"]')
    .or(page.getByRole("button", { name: "Resize column: Person" }))
    .first();
  return edge.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    let hold = 0;
    for (let at = -16; at <= 16; at++) {
      const hit = document.elementFromPoint(x + at, y);
      if (hit && element.contains(hit)) hold++;
    }
    return { x, y, hold };
  });
}

for (const { name, path } of KITS) {
  test(`${name}: a column takes the width its edge is dragged to`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(path);
    const person = heading(page, "Person");
    const beside = heading(page, "Role");
    await expect(person).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const before = await widthOf(person);
    const besideBefore = await widthOf(beside);

    const { x, y, hold } = await edgeOf(page, person);
    expect(hold).toBeGreaterThanOrEqual(HOLD);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + DRAG, y, { steps: 6 });
    await page.mouse.up();

    await expect
      .poll(async () => (await widthOf(person)) - before)
      .toBeGreaterThanOrEqual(KEPT);
    expect((await widthOf(person)) - before).toBeLessThanOrEqual(
      DRAG + ROUNDING
    );
    expect(
      Math.abs((await widthOf(beside)) - besideBefore)
    ).toBeLessThanOrEqual(ROUNDING);
  });
}
