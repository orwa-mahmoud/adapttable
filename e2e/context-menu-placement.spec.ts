import { expect, type Page, test } from "@playwright/test";

import {
  builtAdapters,
  pageDirOf,
  SHOWCASE_FRAMEWORKS,
} from "../apps/showcase/matrix.mjs";

/**
 * A right-click opens the menu at the pointer, in every kit.
 *
 * Each kit positions the menu with its own library, and some of those skip an
 * anchor that has no size or drop it in the page's corner. Only a browser with
 * real layout shows where the menu lands.
 */
const MENU = '[data-adapttable-part="context-menu"]:visible';

/** The gap a kit may leave between the pointer and its menu. */
const GAP = 16;

/** The most a kit's panel may add around the menu's entries, both sides. */
const PANEL_ROOM = 48;

/** Marks the drawn panel of the open menu, for the test to measure. */
const SURFACE = "data-menu-surface";

/**
 * Right-clicks a point of the page and reads where the menu settled. A kit may
 * draw the menu inside its library's own padded panel, so the box is that of
 * the nearest element with a background: the panel a person sees.
 */
async function menuAt(page: Page, x: number, y: number) {
  await page.mouse.click(x, y, { button: "right" });
  const menu = page.locator(MENU).first();
  await expect(menu).toBeVisible();
  // Opening animations scale the menu, so read the box once it has settled.
  await menu.evaluate((element) =>
    Promise.all(
      element.getAnimations({ subtree: true }).map((item) => item.finished)
    )
  );
  await menu.evaluate((element, mark) => {
    const drawn = (node: Element): boolean => {
      const color = getComputedStyle(node).backgroundColor;
      return color !== "transparent" && color !== "rgba(0, 0, 0, 0)";
    };
    let surface: Element = element;
    while (!drawn(surface) && surface.parentElement !== document.body) {
      if (!surface.parentElement) break;
      surface = surface.parentElement;
    }
    // A menu that no ancestor paints is measured as it is.
    (drawn(surface) ? surface : element).setAttribute(mark, "");
  }, SURFACE);
  const box = await page.locator(`[${SURFACE}]`).boundingBox();
  const entries = await menu.boundingBox();
  if (!box || !entries) throw new Error("the menu has no box");
  // A larger painted element is the page behind the menu, not its panel.
  expect(box.width - entries.width).toBeLessThanOrEqual(PANEL_ROOM);
  expect(box.height - entries.height).toBeLessThanOrEqual(PANEL_ROOM);
  return box;
}

const PAGES = SHOWCASE_FRAMEWORKS.flatMap(({ key }) =>
  builtAdapters(key).map((adapter) => `/${pageDirOf(adapter, "columns")}/`)
);

for (const path of PAGES) {
  test(`${path}: the right-click menu opens at the pointer`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(path);
    const cell = page
      .locator('.mx-demo tbody [data-adapttable-part="cell"]')
      .first();
    await cell.evaluate((element) =>
      element.scrollIntoView({ block: "center", behavior: "instant" })
    );
    const at = await cell.boundingBox();
    if (!at) throw new Error("the first cell has no box");
    const x = Math.round(at.x + at.width / 2);
    const y = Math.round(at.y + at.height / 2);
    const menu = await menuAt(page, x, y);

    // A side of the menu meets the pointer, or it moved to stay in the window.
    expect(menu.x).toBeGreaterThanOrEqual(0);
    expect(menu.y).toBeGreaterThanOrEqual(0);
    expect(menu.x + menu.width).toBeLessThanOrEqual(1280);
    expect(menu.y + menu.height).toBeLessThanOrEqual(800);
    expect(x).toBeGreaterThanOrEqual(menu.x - GAP);
    expect(x).toBeLessThanOrEqual(menu.x + menu.width + GAP);
    expect(y).toBeGreaterThanOrEqual(menu.y - GAP);
    expect(y).toBeLessThanOrEqual(menu.y + menu.height + GAP);
  });
}
