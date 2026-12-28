import { expect, test } from "@playwright/test";

import { builtAdapters, pathOf } from "../apps/showcase/matrix.mjs";

/**
 * A table with a pinned column measures its scroll box. The browser raises
 * "ResizeObserver loop" on the window when a measurement changes what is being
 * measured before it is delivered.
 */
for (const kit of builtAdapters("vue")) {
  test(`${kit.key}: resizing the window raises no error`, async ({ page }) => {
    await page.addInitScript(() => {
      const errors: string[] = [];
      Object.assign(window, { raisedErrors: errors });
      window.addEventListener("error", (event) => errors.push(event.message));
    });
    await page.setViewportSize({ width: 1300, height: 900 });
    await page.goto(`/vue/${pathOf(kit)}/column-groups/`);
    const pinned = page.locator(".mx-demo thead [data-pinned]").first();
    await expect(pinned).toBeVisible();
    for (let width = 1280; width >= 900; width -= 20) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve))
          )
      );
    }
    await expect(pinned).toBeVisible();
    expect(
      await page.evaluate(() => Reflect.get(window, "raisedErrors"))
    ).toEqual([]);
  });
}
