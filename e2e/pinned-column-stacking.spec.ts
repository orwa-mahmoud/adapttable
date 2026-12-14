import { expect, test } from "@playwright/test";

/**
 * A pinned column stays on top of the columns scrolled under it in every
 * kit: no control inside a scrolled cell (a button label, a chip) paints
 * over the sticky pinned cells.
 */

const DEMOS = [
  "/angular-cdk/",
  "/antd/",
  "/aria/",
  "/base-ui/",
  "/chakra/",
  "/mantine/",
  "/material/",
  "/mui/",
  "/ng-bootstrap/",
  "/ng-zorro/",
  "/ngx-bootstrap/",
  "/radix/",
  "/shadcn/",
  "/spartan/",
  "/taiga-ui/",
  "/tailwind/",
  "/unstyled/",
  "/vue/ant-design-vue/",
  "/vue/element-plus/",
  "/vue/headless-ui/",
  "/vue/naive-ui/",
  "/vue/nuxt-ui/",
  "/vue/quasar/",
  "/vue/reka-ui/",
  "/vue/shadcn-vue/",
  "/vue/unstyled/",
  "/vue/vuetify/",
] as const;

test.use({ viewport: { width: 900, height: 900 } });

for (const route of DEMOS) {
  test(`${route}: scrolled cells stay beneath a pinned column`, async ({
    page,
  }) => {
    await page.goto(route);
    const rows = page.locator('[data-adapttable-part="row"]');
    await expect(rows.first()).toBeVisible();
    await page
      .locator('[data-adapttable-part="column-menu-button"]')
      .first()
      .click();
    const pin = page
      .getByRole("button", { name: "Pin to start: Person" })
      .first();
    await pin.waitFor();
    console.log(
      "pin-diag",
      route,
      await pin.evaluate((el) => {
        const rects: string[] = [];
        for (
          let node: Element | null = el;
          node && rects.length < 7;
          node = node.parentElement
        ) {
          const r = node.getBoundingClientRect();
          rects.push(
            `${node.tagName.toLowerCase()} ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`
          );
        }
        return JSON.stringify({
          vw: innerWidth,
          vh: innerHeight,
          sy: scrollY,
          rects,
        });
      })
    );
    await pin.click();
    // Close the menu so its items do not sit over the table being probed.
    const menuItem = page
      .locator('[data-adapttable-part="column-menu-item"]')
      .first();
    await expect(async () => {
      if (await menuItem.isVisible()) await page.mouse.click(4, 4);
      await expect(menuItem).toBeHidden({ timeout: 500 });
    }).toPass();
    // The pinned data cells are the sticky ones.
    await page.waitForFunction(() =>
      [
        ...document.querySelectorAll(
          '[data-adapttable-part="row"] [data-adapttable-part="cell"]'
        ),
      ].some((cell) => getComputedStyle(cell).position === "sticky")
    );

    const covered = await page.evaluate(async () => {
      const cells = [
        ...document.querySelectorAll<HTMLElement>(
          '[data-adapttable-part="row"] [data-adapttable-part="cell"]'
        ),
      ].filter((cell) => getComputedStyle(cell).position === "sticky");
      let box = cells[0]?.parentElement ?? null;
      while (box && !(box.scrollWidth > box.clientWidth + 1))
        box = box.parentElement;
      if (!box) return ["no horizontal scroller"];
      box.scrollLeft = 10_000;
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      );
      const misses: string[] = [];
      for (const cell of cells) {
        const r = cell.getBoundingClientRect();
        if (r.bottom <= 0 || r.top >= innerHeight) continue;
        for (const fx of [0.2, 0.5, 0.8])
          for (const fy of [0.3, 0.5, 0.7]) {
            const hit = document.elementFromPoint(
              r.left + r.width * fx,
              r.top + r.height * fy
            );
            // Only another cell painting over the pinned one is the defect;
            // a sticky toolbar above the rows is the page's own layer.
            if (
              hit &&
              hit !== cell &&
              !cell.contains(hit) &&
              hit.closest('[data-adapttable-part="row"]')
            )
              misses.push(
                hit
                  .closest("[data-adapttable-part]")
                  ?.getAttribute("data-adapttable-part") ?? hit.tagName
              );
          }
      }
      return misses;
    });
    expect(covered).toEqual([]);
  });
}
