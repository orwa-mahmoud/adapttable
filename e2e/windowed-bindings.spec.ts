import { expect, type Locator, type Page, test } from "@playwright/test";

const pages = [
  {
    binding: "React",
    route: "/mantine/scale/",
    automatic: undefined,
    rows: 1000,
  },
  {
    binding: "Vue",
    route: "/vue/unstyled/scale/",
    automatic: "desktop",
    rows: 1000,
  },
  {
    binding: "Angular",
    route: "/angular-cdk/scale/",
    automatic: "mobile",
    rows: 100,
  },
] as const;

async function distantRow(page: Page): Promise<number> {
  const fromId = await page
    .locator("[data-row-id]")
    .evaluateAll((nodes) =>
      nodes.reduce(
        (max, node) => Math.max(max, Number(node.getAttribute("data-row-id"))),
        0
      )
    );
  if (fromId > 0) return fromId;
  return page
    .locator("[data-index]")
    .evaluateAll((nodes) =>
      nodes.reduce(
        (max, node) =>
          Math.max(max, Number(node.getAttribute("data-index")) + 1),
        0
      )
    );
}

/** Desktop boxes use `scroll-box`. Angular phone cards scroll the cards list. */
async function scrollSurface(page: Page): Promise<void> {
  const box = page.locator('[data-adapttable-part="scroll-box"]');
  const target =
    (await box.count()) > 0
      ? box
      : page.locator('[data-adapttable-part="cards"]');
  await target.evaluate((node) => {
    node.scrollTop = node.scrollHeight;
  });
}

async function expectWindow(
  page: Page,
  entries: Locator,
  above: number,
  scroll: () => Promise<void>
): Promise<void> {
  await expect
    .poll(async () => {
      const mounted = await entries.count();
      return mounted > 0 && mounted < above;
    })
    .toBe(true);
  const named = page.locator('[data-row-id="1"]');
  if ((await named.count()) > 0) await expect(named).toBeVisible();
  else await expect(entries.first()).toBeVisible();
  await scroll();
  await expect.poll(async () => distantRow(page)).toBeGreaterThan(above / 2);
}

for (const pageCase of pages) {
  for (const mobile of [false, true] as const) {
    const layout = mobile ? "card" : "row";
    test(`${pageCase.binding} ${layout}s follow the measured window count`, async ({
      page,
    }) => {
      await page.setViewportSize(
        mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 }
      );
      const item = layout;
      const automatic =
        (mobile && pageCase.automatic === "mobile") ||
        (!mobile && pageCase.automatic === "desktop");
      const above = pageCase.rows;
      const below = Math.max(1, above - 1);
      await page.goto(`${pageCase.route}?rows=${below}&all=1&virtualize=auto`);
      const entries = page.locator(`[data-adapttable-part="${item}"]`);
      await expect(entries).toHaveCount(below);

      await page.goto(`${pageCase.route}?rows=${above}&all=1&virtualize=auto`);
      if (automatic) {
        await expectWindow(page, entries, above, () => scrollSurface(page));
      } else {
        await expect(entries).toHaveCount(above);
        const named = page.locator('[data-row-id="1"]');
        if ((await named.count()) > 0) await expect(named).toBeVisible();
        else await expect(entries.first()).toBeVisible();
      }

      await page.goto(`${pageCase.route}?rows=${above}&all=1&virtualize=0`);
      await expect(entries).toHaveCount(above);

      await page.goto(
        `${pageCase.route}?rows=${above}&all=1&virtualize=1&maxHeight=480`
      );
      await expectWindow(page, entries, above, () => scrollSurface(page));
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
