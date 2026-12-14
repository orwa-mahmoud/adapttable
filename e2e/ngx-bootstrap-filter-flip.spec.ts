import { expect, test } from "@playwright/test";

/**
 * ngx-bootstrap's filters card, opened with too little room below its
 * trigger, flips above it: never to a side, and never throws while the page
 * scrolls and the card is placed again.
 */
for (const dir of ["ltr", "rtl"] as const) {
  test(`ngx-bootstrap: a ${dir} filters card short of room below stays above or below, without errors`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width: 1280, height: 520 });
    await page.goto(
      dir === "rtl" ? "/ngx-bootstrap/rtl/" : "/ngx-bootstrap/filtering/"
    );
    const trigger = page
      .locator('[data-adapttable-part="filters-button"]')
      .first();
    await expect(trigger).toBeVisible();
    // Put the trigger at the bottom of the viewport, where the card cannot
    // fit below it.
    await trigger.evaluate((element) => {
      const top = element.getBoundingClientRect().bottom + window.scrollY;
      window.scrollTo(0, Math.max(0, top - window.innerHeight + 8));
    });
    await trigger.click();
    const card = page.locator("popover-container.adapttable-filter-popover");
    await expect(card).toBeVisible();
    for (const step of [-40, 40, -20, 20]) {
      await page.mouse.wheel(0, step);
      await page.waitForTimeout(60);
    }
    await expect
      .poll(() => card.getAttribute("class"))
      .toMatch(/bs-popover-(?:top|bottom)\b/);
    expect(await card.getAttribute("class")).not.toMatch(
      /bs-popover-(?:start|end|left|right)\b/
    );
    expect(errors).toEqual([]);
  });
}
