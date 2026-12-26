import { expect, type Locator, test } from "@playwright/test";

import { builtAdapters, pathOf } from "../apps/showcase/matrix.mjs";

/**
 * A select inside the Filters panel opens a list the reader can see and press:
 * not cut off by the panel's scrolling body, not covered by the fields below,
 * not left off the screen. A kit with native selects has the browser's list.
 */

const KITS = (["react", "angular", "vue"] as const).flatMap((framework) =>
  builtAdapters(framework).map((kit) => ({
    name: `${framework}/${kit.key}`,
    page: `${framework === "vue" ? "/vue" : ""}/${pathOf(kit)}/filtering/?locale=en`,
  }))
);

const SCREENS = {
  desktop: { width: 1280, height: 900 },
  phone: { width: 390, height: 844 },
} as const;

/** A select a kit draws itself: Headless UI's is a button that opens a list. */
const FIELD = ':is([role="combobox"], [aria-haspopup="listbox"]):not(select)';

/**
 * The choices that cannot be pressed at their middle, because something cuts
 * them off or stands before them. A choice its own list has scrolled away is
 * in reach.
 */
const outOfReach = (choices: Locator) =>
  choices.evaluateAll((options, field) => {
    /** Whether the option's own list, which may scroll, has it in view. */
    const inOwnList = (option: Element, y: number): boolean => {
      for (let at = option.parentElement; at; at = at.parentElement) {
        // The panel around the fields is no list of choices.
        if (at.querySelector(field)) return true;
        if (getComputedStyle(at).overflowY === "visible") continue;
        const { top, bottom } = at.getBoundingClientRect();
        if (y < top || y > bottom) return false;
      }
      return true;
    };
    // A library may close the page to presses while its list is open. What is
    // drawn over the list still hides it.
    const open = document.createElement("style");
    open.textContent = "* { pointer-events: auto !important; }";
    document.head.append(open);
    const missed = options
      .filter((option) => {
        const box = option.getBoundingClientRect();
        const x = box.x + box.width / 2;
        const y = box.y + box.height / 2;
        if (!inOwnList(option, y)) return false;
        const hit = document.elementFromPoint(x, y);
        return hit === null || !option.contains(hit);
      })
      .map((option) => option.textContent.trim());
    open.remove();
    return missed;
  }, FIELD);

for (const kit of KITS)
  for (const [screen, viewport] of Object.entries(SCREENS))
    test(`${kit.name}: a filter's choices are in reach on a ${screen}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto(kit.page);
      await page
        .locator(".mx-demo")
        .getByRole("button", { name: /^Filters/ })
        .filter({ visible: true })
        .first()
        .click();
      const form = page
        .locator('[data-adapttable-part="filters-form"]')
        .filter({ visible: true })
        .last();
      await expect(form).toBeVisible();
      const fields = form.locator(FIELD);
      await expect(
        fields.or(form.locator("select")).filter({ visible: true }).first()
      ).toBeVisible();
      test.skip((await fields.count()) === 0, "The kit has native selects");

      // The last field and the one before it, whose list has a field below.
      const count = await fields.count();
      for (const index of [count - 1, count - 2].filter((at) => at >= 0)) {
        const field = fields.nth(index);
        await field.scrollIntoViewIfNeeded();
        // Ant Design draws its choices beside the ones it names for a reader.
        const choices = page
          .getByRole("option")
          .or(page.locator(".ant-select-item-option"))
          .filter({ visible: true })
          .filter({ hasText: /\S/ });
        await expect(async () => {
          // Forced: some kits draw the chosen value over the field itself.
          await field.click({ force: true });
          await expect(choices).not.toHaveCount(0, { timeout: 1000 });
        }).toPass();
        // A list placed by a frame or two settles first.
        await expect.poll(() => outOfReach(choices)).toEqual([]);

        await page.keyboard.press("Escape");
        await expect(choices).toHaveCount(0);
        await expect(form).toBeVisible();
      }
    });
