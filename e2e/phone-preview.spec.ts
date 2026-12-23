import { expect, type Locator, type Page, test } from "@playwright/test";

import { builtAdapters, pathOf } from "../apps/showcase/matrix.mjs";
import {
  MOBILE_LAYOUTS,
  MOBILE_TEXT,
} from "../apps/showcase/src/shared/mobileScenario";

/**
 * The phone preview on the demo pages: a table drawn as phone cards inside a
 * phone-sized frame. On a wide screen its switches stand in a column beside
 * the phone; on a tablet they run above it; on a phone the screen is the
 * frame. The layout is one stylesheet for the three frameworks, so each
 * framework's first kit is the proof for all of its kits.
 */

const DESKTOP = { width: 1440, height: 900 };
const TABLET = { width: 768, height: 1024 };
const PHONE = { width: 390, height: 844 };

/** Widths the page must never scroll sideways at. */
const NO_SIDEWAYS_SCROLL = [360, TABLET.width, DESKTOP.width];

/** The label of the layout that draws a table instead of cards. */
const TABLE_LAYOUT = MOBILE_LAYOUTS.find(
  (option) => option.value === "table"
)!.label;

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** An element's box, once it is on screen. */
async function boxOf(locator: Locator): Promise<Box> {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  if (!box) throw new Error("the element has no box");
  return box;
}

const demo = (page: Page) => page.locator(".mx-demo");
const switches = (page: Page) => demo(page).locator(":scope > .hint-row");
const stage = (page: Page) => demo(page).locator(":scope > .mx-demo__body");
const frame = (page: Page) => stage(page).locator(":scope > .phone-frame");

/** How far the document scrolls sideways, in px. */
const sidewaysScroll = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth
  );

/** Whether two boxes share part of the page's height. */
const sharesHeight = (first: Box, second: Box) =>
  first.y < second.y + second.height && second.y < first.y + first.height;

for (const framework of ["react", "angular", "vue"] as const) {
  const [kit] = builtAdapters(framework);
  if (!kit) throw new Error(`no built ${framework} kit to open`);
  const root = `${framework === "vue" ? "/vue" : ""}/${pathOf(kit)}`;

  test.describe(`${framework}/${kit.key}: the phone preview`, () => {
    test("stands beside its switches on a wide screen", async ({ page }) => {
      await page.setViewportSize(DESKTOP);
      await page.goto(`${root}/mobile-cards/`);
      await expect(
        frame(page).locator('[data-adapttable-part="card"]').first()
      ).toBeVisible();

      const phone = await boxOf(frame(page));
      const column = await boxOf(switches(page));
      const surface = await boxOf(stage(page));
      expect(phone.width).toBeLessThanOrEqual(400);
      expect(sharesHeight(column, phone)).toBe(true);
      expect(column.x + column.width).toBeLessThanOrEqual(surface.x + 1);
      // The phone stands inside the stage, clear of the switches.
      expect(phone.x).toBeGreaterThanOrEqual(surface.x);
      expect(phone.x + phone.width).toBeLessThanOrEqual(
        surface.x + surface.width + 1
      );

      // The host's line is the phone's caption, not a line under the switches.
      const caption = await boxOf(
        demo(page).locator(":scope > [data-demo-log]")
      );
      expect(caption.x).toBeGreaterThanOrEqual(surface.x - 1);
      expect(caption.y).toBeGreaterThanOrEqual(phone.y + phone.height - 1);
    });

    test("names each group of switches once it has a column", async ({
      page,
    }) => {
      await page.setViewportSize(DESKTOP);
      await page.goto(`${root}/mobile-cards/`);
      const group = page.getByRole("group", {
        name: MOBILE_TEXT.layout,
        exact: true,
      });
      await expect(group).toBeVisible();
      const drawnName = () =>
        group.evaluate(
          (element) => getComputedStyle(element, "::before").content
        );
      expect(await drawnName()).not.toBe("none");

      // In a row the groups stand side by side with no room for a name.
      await page.setViewportSize(TABLET);
      await expect.poll(drawnName).toBe("none");
      await expect(group).toBeVisible();
    });

    test("mirrors in a right-to-left box", async ({ page }) => {
      await page.setViewportSize(DESKTOP);
      await page.goto(`${root}/mobile-cards/`);
      await expect(frame(page)).toBeVisible();
      await demo(page).evaluate((element) => {
        element.setAttribute("dir", "rtl");
      });
      const column = await boxOf(switches(page));
      const surface = await boxOf(stage(page));
      expect(surface.x + surface.width).toBeLessThanOrEqual(column.x + 1);
    });

    for (const viewport of [TABLET, PHONE]) {
      test(`keeps its switches above it at ${String(viewport.width)}px`, async ({
        page,
      }) => {
        await page.setViewportSize(viewport);
        await page.goto(`${root}/mobile-cards/`);
        await expect(
          stage(page).locator('[data-adapttable-part="card"]').first()
        ).toBeVisible();
        const column = await boxOf(switches(page));
        const surface = await boxOf(stage(page));
        expect(column.y + column.height).toBeLessThanOrEqual(surface.y + 1);
        expect(Math.abs(column.width - surface.width)).toBeLessThanOrEqual(1);
      });
    }

    for (const width of NO_SIDEWAYS_SCROLL) {
      for (const feature of ["mobile-cards", "grouping"]) {
        test(`${feature} never scrolls sideways at ${String(width)}px`, async ({
          page,
        }) => {
          await page.setViewportSize({ width, height: 900 });
          await page.goto(`${root}/${feature}/`);
          await expect(stage(page)).toBeVisible();
          if (feature === "grouping") {
            await page
              .getByRole("button", { name: "Mobile selects", exact: true })
              .click();
            await expect(frame(page)).toBeVisible();
          }
          expect(await sidewaysScroll(page)).toBeLessThanOrEqual(1);
        });
      }
    }

    test("gives the table the whole box when the frame goes", async ({
      page,
    }) => {
      await page.setViewportSize(DESKTOP);
      await page.goto(`${root}/mobile-cards/`);
      await expect(frame(page)).toBeVisible();

      const table = page.getByRole("button", {
        name: TABLE_LAYOUT,
        exact: true,
      });
      await table.focus();
      await page.keyboard.press("Enter");
      await expect(table).toHaveAttribute("aria-pressed", "true");
      await expect(frame(page)).toHaveCount(0);

      // The pressed switch moved with its row: it keeps the focus and stays
      // where the reader can see it.
      await expect(table).toBeFocused();
      await expect(table).toBeInViewport();
      const box = await boxOf(demo(page));
      const surface = await boxOf(stage(page));
      const column = await boxOf(switches(page));
      expect(box.width - surface.width).toBeLessThanOrEqual(2);
      expect(column.y + column.height).toBeLessThanOrEqual(surface.y + 1);
    });

    test("frames the grouping page's phone selects the same way", async ({
      page,
    }) => {
      await page.setViewportSize(DESKTOP);
      await page.goto(`${root}/grouping/`);
      await expect(stage(page)).toBeVisible();
      await expect(frame(page)).toHaveCount(0);

      const mobile = page.getByRole("button", {
        name: "Mobile selects",
        exact: true,
      });
      await mobile.focus();
      await page.keyboard.press("Enter");
      await expect(mobile).toHaveAttribute("aria-pressed", "true");
      await expect(mobile).toBeFocused();
      await expect(mobile).toBeInViewport();

      const phone = await boxOf(frame(page));
      const column = await boxOf(switches(page));
      const surface = await boxOf(stage(page));
      expect(phone.width).toBeLessThanOrEqual(400);
      expect(sharesHeight(column, phone)).toBe(true);
      expect(column.x + column.width).toBeLessThanOrEqual(surface.x + 1);
      // With no caption under it, the stage runs to the foot of the box.
      const box = await boxOf(demo(page));
      expect(
        Math.abs(box.y + box.height - (surface.y + surface.height))
      ).toBeLessThanOrEqual(2);
    });
  });
}
