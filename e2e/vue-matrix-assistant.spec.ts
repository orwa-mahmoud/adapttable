/** Native assistant launchers must fit their control and remain keyboard operable. */
import { expect, test } from "@playwright/test";

import { builtAdapters, pathOf } from "../apps/showcase/matrix.mjs";

for (const kit of builtAdapters("vue")) {
  for (const width of [1440, 390]) {
    for (const locale of ["en", "ar"]) {
      test(`${kit.key}: ${width}px ${locale} assistant launcher fits and restores keyboard focus`, async ({
        page,
      }, info) => {
        await page.setViewportSize({ width, height: 900 });
        await page.addInitScript(() =>
          localStorage.setItem("adapttable-demo-theme", "dark")
        );
        await page.goto(`/vue/${pathOf(kit)}/ai/?locale=${locale}`);
        const launcher = page.locator(
          '[data-adapttable-part="assistant-launcher"]'
        );
        await expect(launcher).toBeVisible();
        const box = (await launcher.boundingBox())!;
        // A 56 px circle in every kit, and the mark fills it.
        expect(Math.abs(box.width - 56)).toBeLessThanOrEqual(1);
        expect(Math.abs(box.height - 56)).toBeLessThanOrEqual(1);
        const mark = (await launcher
          .locator('[data-adapttable-part="assistant-launcher-mark"]')
          .boundingBox())!;
        expect(Math.abs(mark.width - box.width)).toBeLessThanOrEqual(1);
        expect(Math.abs(mark.height - box.height)).toBeLessThanOrEqual(1);
        expect(Math.abs(mark.x - box.x)).toBeLessThanOrEqual(1);
        expect(Math.abs(mark.y - box.y)).toBeLessThanOrEqual(1);
        for (let repeat = 0; repeat < 2; repeat++) {
          await launcher.focus();
          await launcher.press("Enter");
          const composer = page.locator(
            '[data-adapttable-part="assistant-input"]'
          );
          await expect(composer).toBeVisible();
          await expect(composer).toBeFocused();
          if (repeat === 0) {
            const path = info.outputPath(
              `${kit.key}-${width}-${locale}-assistant-open.png`
            );
            await page.screenshot({ path, animations: "disabled" });
            await info.attach("native assistant open", {
              path,
              contentType: "image/png",
            });
          }
          await page.keyboard.press("Escape");
          await expect(composer).toHaveCount(0);
          await expect(launcher).toBeFocused();
        }
        await page.locator(".ai-demo").evaluate((element) =>
          window.scrollBy({
            top: element.getBoundingClientRect().top - 80,
            behavior: "instant",
          })
        );
        const path = info.outputPath(
          `${kit.key}-${width}-${locale}-assistant-closed.png`
        );
        await page.screenshot({ path, animations: "disabled" });
        await info.attach("native assistant closed", {
          path,
          contentType: "image/png",
        });
      });
    }
  }
}
