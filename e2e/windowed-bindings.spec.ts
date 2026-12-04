import { expect, test } from "@playwright/test";

const pages = [
  {
    binding: "React",
    route: "/mantine/scale/",
    desktop: undefined,
    mobile: 1000,
  },
  {
    binding: "Vue",
    route: "/vue/unstyled/scale/",
    desktop: 1000,
    mobile: undefined,
  },
  {
    binding: "Angular",
    route: "/angular-cdk/scale/",
    desktop: undefined,
    mobile: 100,
  },
] as const;

for (const pageCase of pages) {
  for (const mobile of [false, true] as const) {
    const threshold = mobile ? pageCase.mobile : pageCase.desktop;
    const layout = mobile ? "card" : "row";
    test(`${pageCase.binding} ${layout}s follow the measured window count`, async ({
      page,
    }) => {
      await page.setViewportSize(
        mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 }
      );
      const item = layout;
      const below = threshold === undefined ? 250 : Math.max(1, threshold - 1);
      const above = threshold ?? 250;
      await page.goto(`${pageCase.route}?rows=${below}&all=1&virtualize=auto`);
      const entries = page.locator(`[data-adapttable-part="${item}"]`);
      await expect(entries).toHaveCount(below);

      if (threshold !== undefined) {
        await page.goto(
          `${pageCase.route}?rows=${above}&all=1&virtualize=auto`
        );
        await expect.poll(async () => entries.count()).toBeLessThan(above);
      }

      await page.goto(`${pageCase.route}?rows=${above}&all=1&virtualize=0`);
      await expect(entries).toHaveCount(above);
    });
  }
}

for (const [binding, route] of [
  ["React", "/mantine/scale/"],
  ["Vue", "/vue/headless-ui/scale/"],
  ["Angular", "/unstyled/scale/"],
] as const) {
  for (const mobile of [false, true]) {
    test(`${binding} expands its ${mobile ? "card" : "row"} window for native print`, async ({
      page,
    }) => {
      await page.setViewportSize(
        mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 }
      );
      const count = 100;
      await page.goto(
        `${route}?rows=${count}&all=1&virtualize=1&maxHeight=480`
      );
      const part = mobile ? "card" : "row";
      const entries = page.locator(`[data-adapttable-part="${part}"]`);
      const windowIsMounted = () =>
        expect
          .poll(async () => {
            const mounted = await entries.count();
            return mounted > 0 && mounted < count;
          })
          .toBe(true);
      await windowIsMounted();

      await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
      await expect(entries).toHaveCount(count);

      await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
      await windowIsMounted();
    });
  }
}
