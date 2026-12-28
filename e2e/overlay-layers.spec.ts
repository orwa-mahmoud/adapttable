import { expect, type Locator, type Page, test } from "@playwright/test";

import { builtAdapters, pathOf } from "../apps/showcase/matrix.mjs";
import { configureFeatureLab } from "./feature-lab";

/**
 * What opens from inside another surface is drawn over it. The command palette
 * is the case every surface meets: its shortcut answers wherever the focus is.
 */

const part = (page: Page, name: string) =>
  page.locator(`[data-adapttable-part="${name}"]`);

/** A button of the table itself, not of the page around it. */
const tableButton = (page: Page, name: RegExp) =>
  part(page, "root").first().getByRole("button", { name }).first();

/** Whether a press on the middle of the element reaches it. */
const reachable = (element: Locator) =>
  element.evaluate((node) => {
    const { left, top, width, height } = node.getBoundingClientRect();
    const hit = document.elementFromPoint(left + width / 2, top + height / 2);
    return hit !== null && node.contains(hit);
  });

/** The Feature Lab with the palette on, at a desktop's size. */
async function openLab(page: Page, kit: string): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/all-options/?kit=${kit}&live=off&locale=en`);
  await configureFeatureLab(page, "command palette (⌘K)", "On");
}

async function expectPaletteOnTop(page: Page): Promise<void> {
  await page.keyboard.press("ControlOrMeta+k");
  await expect(part(page, "command-input").first()).toBeFocused();
  await expect
    .poll(() => reachable(part(page, "command-input").first()))
    .toBe(true);
  await expect
    .poll(() => reachable(part(page, "command-item").first()))
    .toBe(true);
}

for (const kit of builtAdapters("react")) {
  for (const screen of ["desktop", "phone"] as const) {
    test.describe(`${kit.key} on a ${screen}`, () => {
      test.beforeEach(async ({ page }) => {
        await openLab(page, kit.key);
      });

      const fit = async (page: Page) => {
        if (screen === "phone")
          await page.setViewportSize({ width: 390, height: 844 });
      };

      test("the command palette opens over the filters card", async ({
        page,
      }) => {
        await fit(page);
        await tableButton(page, /^Filters/).click();
        await expect(part(page, "filters-form").last()).toBeVisible();
        await expectPaletteOnTop(page);
      });

      test("the command palette opens over the filters drawer", async ({
        page,
      }) => {
        await configureFeatureLab(page, "filters container", "Drawer");
        await fit(page);
        await tableButton(page, /^Filters/).click();
        await expect(part(page, "filters-form").last()).toBeVisible();
        await expectPaletteOnTop(page);
      });
    });
  }

  test(`${kit.key}: the command palette opens over the Columns menu`, async ({
    page,
  }) => {
    await openLab(page, kit.key);
    await tableButton(page, /^Columns$/).click();
    await expect(part(page, "column-menu-item").first()).toBeVisible();
    await expectPaletteOnTop(page);
  });

  test(`${kit.key}: a fullscreen table shows its overlays over its sticky header`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`/${kit.key}/?locale=en`);
    const root = page.locator('.mx-demo [data-adapttable-part="root"]');
    await root
      .getByRole("button", { name: "Enter fullscreen", exact: true })
      .click();
    await expect
      .poll(() => page.evaluate(() => document.fullscreenElement !== null))
      .toBe(true);
    await tableButton(page, /^Columns$/).click();
    const entries = root.locator('[data-adapttable-part="column-menu-item"]');
    await expect(entries.first()).toBeVisible();
    for (const entry of [entries.first(), entries.last()]) {
      await entry.scrollIntoViewIfNeeded();
      await expect.poll(() => reachable(entry)).toBe(true);
    }
  });
}

for (const kit of [...builtAdapters("vue"), ...builtAdapters("angular")]) {
  const site = kit.framework === "vue" ? "/vue" : "";
  for (const from of ["the toolbar", "an open filters panel"] as const) {
    test(`${kit.key}: the palette from ${from} takes what is typed and gives the keyboard back`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(`${site}/${pathOf(kit)}/filtering/?locale=en`);
      const button = part(page, "filters-button").first();
      if (from === "the toolbar") await button.focus();
      else {
        await button.click();
        await expect(part(page, "filters-form").last()).toBeVisible();
      }
      await page.keyboard.press("ControlOrMeta+k");
      const search = part(page, "command-input").first();
      await expect(search).toBeFocused();
      await page.keyboard.type("cl");
      await expect(search).toHaveValue("cl");
      await page.keyboard.press("Escape");
      await expect(search).toHaveCount(0);
      await expect
        .poll(() =>
          page.evaluate(() => document.activeElement !== document.body)
        )
        .toBe(true);
    });
  }
}
