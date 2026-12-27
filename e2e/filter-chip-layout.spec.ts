import { expect, type Locator, test } from "@playwright/test";

import { builtAdapters, pathOf } from "../apps/showcase/matrix.mjs";
import { ANGULAR_KITS, angularPart } from "./angular-kit";
import { expectMatchingRows } from "./table-total";

const KITS = (["react", "angular", "vue"] as const).flatMap((framework) =>
  builtAdapters(framework).map((kit) => ({
    name: `${framework}/${kit.key}`,
    page: `${framework === "vue" ? "/vue" : ""}/${pathOf(kit)}/filtering/?locale=en`,
  }))
);

/** How many of the list's items draw a bullet or a number beside them. */
const drawnMarkers = (chips: Locator) =>
  chips.locator("li").evaluateAll(
    (items) =>
      items.filter((item) => {
        const { display, listStyleType, listStyleImage } =
          getComputedStyle(item);
        return (
          display.includes("list-item") &&
          (listStyleType !== "none" || listStyleImage !== "none")
        );
      }).length
  );

/** What a press on a button hits: its box, and what in it reaches outside. */
const pressBox = (button: Locator) =>
  button.evaluate((element) => {
    const boxes = [element, ...element.querySelectorAll("*")].map((part) =>
      part.getBoundingClientRect()
    );
    return {
      width:
        Math.max(...boxes.map((box) => box.right)) -
        Math.min(...boxes.map((box) => box.left)),
      height:
        Math.max(...boxes.map((box) => box.bottom)) -
        Math.min(...boxes.map((box) => box.top)),
    };
  });

/** A control a finger can hit: at least 44 by 44 px. */
async function expectPhoneTarget(control: Locator) {
  await expect(control).toBeVisible();
  await expect
    .poll(async () => (await control.boundingBox())?.width ?? 0)
    .toBeGreaterThanOrEqual(44);
  await expect
    .poll(async () => (await control.boundingBox())?.height ?? 0)
    .toBeGreaterThanOrEqual(44);
}

for (const kit of KITS) {
  test(`${kit.name}: active filters are wrapping chips with usable removal controls`, async ({
    page,
  }) => {
    await page.goto(`${kit.page}&flt.f_name=Sefa`);
    const chips = page.locator('.mx-demo [data-adapttable-part="chips"]');
    await expect(chips).toContainText("Sefa");
    expect(await drawnMarkers(chips)).toBe(0);
    await expect(chips).toHaveCSS("display", "flex");
    const remove = chips.getByRole("button", { name: /Remove filter/ }).first();
    await expect(remove).toBeVisible();
    const desktop = await pressBox(remove);
    expect(desktop.width).toBeGreaterThanOrEqual(24);
    expect(desktop.height).toBeGreaterThanOrEqual(24);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect
      .poll(async () => (await remove.boundingBox())!.height)
      .toBeGreaterThanOrEqual(44);
    await expect
      .poll(() => chips.evaluate((e) => e.scrollWidth - e.clientWidth))
      .toBeLessThanOrEqual(1);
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

for (const kit of ANGULAR_KITS) {
  test(`angular/${kit.key}: a phone's remove buttons are easy to hit`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const unbroken = "x".repeat(180);
    await page.goto(`/${kit.key}/filtering/?locale=en&flt.f_name=${unbroken}`);
    const chips = page.locator('.mx-demo [data-adapttable-part="chips"]');
    await expect(chips).toContainText(unbroken);
    await expectPhoneTarget(
      chips.getByRole("button", { name: /Remove filter/ }).first()
    );
    await expectPhoneTarget(
      chips.getByRole("button", { name: "Clear all", exact: true })
    );
    const chip = (await chips
      .locator('[data-adapttable-part="chip"]')
      .first()
      .boundingBox())!;
    expect(chip.x).toBeGreaterThanOrEqual(0);
    expect(chip.x + chip.width).toBeLessThanOrEqual(390);

    await page.goto(`/${kit.key}/grouping/?locale=en`);
    await expectPhoneTarget(
      page.locator('[data-adapttable-part="grouping-chip-remove"]').first()
    );

    await page.goto(`/${kit.key}/saved-views/?locale=en`);
    await expectPhoneTarget(
      page.locator('[data-adapttable-part="saved-view-controls"] button').last()
    );
    await angularPart(kit, page, "views-button").click();
    await expectPhoneTarget(
      page.locator('[data-adapttable-part="views-delete"]').first()
    );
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
