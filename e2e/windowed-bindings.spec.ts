import { expect, test } from "@playwright/test";

const routes = [
  ["Vue", "/vue/headless-ui/scale/"],
  ["Angular", "/unstyled/scale/"],
] as const;

for (const [binding, route] of routes) {
  for (const mobile of [false, true]) {
    test(`${binding} reports the full dataset in its ${mobile ? "card" : "row"} window`, async ({
      page,
    }) => {
      await page.setViewportSize(
        mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 }
      );
      await page.goto(`${route}?rows=250&all=1`);
      const item = mobile ? "card" : "row";
      const position = mobile ? "aria-posinset" : "aria-rowindex";
      const total = mobile ? "aria-setsize" : "aria-rowcount";
      const entries = page.locator(`[data-adapttable-part="${item}"]`);
      const first = entries.first();
      const announced = mobile ? first : page.getByRole("table").first();

      await expect(first).toHaveAttribute(position, "1");
      await expect(announced).toHaveAttribute(total, "250");
      expect(await entries.count()).toBeLessThan(250);

      await first.evaluate((row) => {
        let ancestor = row.parentElement;
        while (ancestor) {
          if (
            ancestor.scrollHeight > ancestor.clientHeight &&
            /^(auto|scroll)$/.test(getComputedStyle(ancestor).overflowY)
          ) {
            ancestor.scrollTop += 2_000;
            return;
          }
          ancestor = ancestor.parentElement;
        }
        window.scrollBy(0, 2_000);
      });
      await expect
        .poll(async () => Number(await first.getAttribute(position)))
        .toBeGreaterThan(1);
      await expect(announced).toHaveAttribute(total, "250");

      await page.goto(`${route}?rows=250&all=1&virtualize=0`);
      await expect(entries).toHaveCount(250);
      await expect(first).not.toHaveAttribute(position);
      await expect(announced).not.toHaveAttribute(total);
    });
  }
}
