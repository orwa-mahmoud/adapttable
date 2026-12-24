import { expect, test } from "@playwright/test";

import { builtAdapters, pathOf } from "../apps/showcase/matrix.mjs";
import { expectMatchingRows } from "./table-total";

const KITS = (["react", "angular", "vue"] as const).flatMap((framework) =>
  builtAdapters(framework).map((kit) => ({
    name: `${framework}/${kit.key}`,
    page: `${framework === "vue" ? "/vue" : ""}/${pathOf(kit)}/filtering/?locale=en`,
  }))
);

for (const kit of KITS) {
  test(`${kit.name}: active filters are wrapping chips with usable removal controls`, async ({
    page,
  }) => {
    await page.goto(`${kit.page}&flt.f_name=Sefa`);
    const chips = page.locator('.mx-demo [data-adapttable-part="chips"]');
    await expect(chips).toContainText("Sefa");
    await expect(chips).toHaveCSS("list-style-type", "none");
    await expect(chips).toHaveCSS("display", "flex");
    const remove = chips.getByRole("button", { name: /Remove filter/ }).first();
    await expect(remove).toBeVisible();
    const desktop = await remove.boundingBox();
    expect(desktop!.width).toBeGreaterThanOrEqual(24);
    expect(desktop!.height).toBeGreaterThanOrEqual(24);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect
      .poll(async () => (await remove.boundingBox())!.height)
      .toBeGreaterThanOrEqual(44);
    expect(
      await chips.evaluate((e) => e.scrollWidth - e.clientWidth)
    ).toBeLessThanOrEqual(1);
    await remove.click();
    await expect(chips).toHaveCount(0);
    await expectMatchingRows(page.locator(".mx-demo"), 16);

    const longValue = "customer-implementation-review-".repeat(6);
    await page.goto(`${kit.page}&flt.f_name=${longValue}`);
    await expect(chips).toContainText(longValue);
    expect(
      await chips.evaluate(
        (element) => element.scrollWidth - element.clientWidth
      )
    ).toBeLessThanOrEqual(1);
    await chips.getByRole("button", { name: "Clear all", exact: true }).click();
    await expect(chips).toHaveCount(0);
  });
}

test("unstyled filtersWith text widget without specs changes the rows and shows a chip", async ({
  page,
}) => {
  await page.goto("/vue/unstyled/filtering/?locale=en&narrow=text");
  const demo = page.locator(".mx-demo");
  await expect(
    demo.locator('[data-adapttable-part="filters-button"]')
  ).toBeVisible();
  const before = await demo.locator('[data-adapttable-part="row"]').count();
  expect(before).toBeGreaterThan(1);
  await demo.locator('[data-adapttable-part="filters-button"]').click();
  await demo.getByRole("textbox", { name: "Person" }).fill("Sefa");
  await expect(
    demo.locator('[data-adapttable-part="chip"]').first()
  ).toContainText("Sefa");
  await expectMatchingRows(demo, 1);
});
