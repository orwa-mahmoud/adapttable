/** Framework navigation retains context without cross-binding documentation leaks. */
import { expect, type Page, test } from "@playwright/test";

import { ORIGIN } from "../../scripts/site.mjs";
import { expectNoBlockingAxe } from "../axe";

const DOCS_URL = "http://localhost:4323";
const SWITCH = "[data-framework-select]:visible";
test.use({ baseURL: DOCS_URL });

async function openNavigation(page: Page): Promise<void> {
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  if (
    (await menu.isVisible()) &&
    (await page
      .locator("starlight-menu-button")
      .getAttribute("aria-expanded")) !== "true"
  )
    await menu.click();
}

test("an unavailable counterpart explains the Angular destination", async ({
  page,
}) => {
  await page.goto("/react/migrate-from-ag-grid/", {
    waitUntil: "domcontentloaded",
  });
  await page.locator(SWITCH).first().selectOption("angular");
  await expect(page).toHaveURL(
    `${DOCS_URL}/angular/getting-started/?unavailable=migrate-from-ag-grid`
  );
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Get started with Angular tables"
  );
  await expect(page.locator("[data-framework-notice]")).toContainText(
    "not available for Angular"
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${ORIGIN}/angular/getting-started/`
  );
  await expect(page.locator("main .sl-markdown-content")).toContainText(
    "AdaptDataTable"
  );
});

test("shared guides remember the framework across navigation and reload", async ({
  page,
}) => {
  await page.goto("/concepts/", { waitUntil: "domcontentloaded" });
  for (const framework of ["angular", "react", "vue"]) {
    await page.locator(SWITCH).first().selectOption(framework);
    await expect(page).toHaveURL(`${DOCS_URL}/concepts/`);
    await expect(page.locator(SWITCH).first()).toHaveValue(framework);
    await page.reload();
    await expect(page.locator(SWITCH).first()).toHaveValue(framework);
    await openNavigation(page);
    if (framework === "vue") {
      await expect(
        page.locator('#starlight__sidebar a[href="/vue/column-menu/"]')
      ).toBeVisible();
      await expect(
        page.locator('#starlight__sidebar a[href="/vue/element-plus/"]')
      ).toBeVisible();
    }
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Headless engine — React, Angular and Vue"
    );
    await expect(
      page
        .locator("#starlight__sidebar a")
        .filter({ hasText: /^Getting started$/ })
        .first()
    ).toHaveAttribute("href", `/${framework}/getting-started/`);
  }
});

test("Angular sidebar and header remain in Angular after changing topics", async ({
  page,
}) => {
  await page.goto("/angular/sparkline/");
  await openNavigation(page);
  await expect(
    page.locator('#starlight__sidebar a[href^="/react/"]')
  ).toHaveCount(0);
  await openNavigation(page);
  await expect(
    page.getByRole("link", { name: "Live demo", exact: true }).first()
  ).toHaveAttribute("href", "/angular/demo/");
  await page.locator('#starlight__sidebar a[href="/angular/sorting/"]').click();
  await expect(page).toHaveURL(`${DOCS_URL}/angular/sorting/`);
  await page.goBack();
  await expect(page).toHaveURL(`${DOCS_URL}/angular/sparkline/`);
  await expect(page.locator(SWITCH).first()).toHaveValue("angular");
});

for (const width of [320, 390]) {
  test(`framework selection remains visible and keyboard accessible at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/react/sorting/", { waitUntil: "domcontentloaded" });
    const select = page.locator(SWITCH).first();
    await expect(select).toBeVisible();
    await expect(select).toHaveValue("react");
    await expect(select.locator("option")).toHaveCount(3);
    const box = await select.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    expect(box!.height).toBeGreaterThanOrEqual(24);
    await expectNoBlockingAxe(page, ".site-brand");
    for (let tabs = 0; tabs < 12; tabs += 1) {
      await page.keyboard.press("Tab");
      if (
        await select.evaluate((element) => element === document.activeElement)
      )
        break;
    }
    await expect(select).toBeFocused();
    const focus = await select.evaluate((element) => ({
      style: getComputedStyle(element).outlineStyle,
      width: Number.parseFloat(getComputedStyle(element).outlineWidth),
    }));
    expect(focus.style).toBe("solid");
    expect(focus.width).toBeGreaterThanOrEqual(2);
    // Native select type-ahead commits on macOS and Linux alike; ArrowDown
    // may only open the macOS menu without selecting its next option.
    await page.keyboard.press("a");
    await expect(page).toHaveURL(`${DOCS_URL}/angular/sorting/`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Angular table sorting and multi-sort"
    );
    await expect(page.locator(SWITCH).first()).toHaveValue("angular");
    await expect(page.locator(SWITCH).first()).toBeVisible();
  });
}

test("landing switches preserve original markup without parsing mutable DOM text", async ({
  page,
}) => {
  await page.goto("/?framework=react");
  const copy = page.locator(".hero__sub[data-angular-copy]");
  const originalText = await copy.innerText();
  const emphasis = await copy.locator("em").elementHandle();
  expect(emphasis).not.toBeNull();
  await copy.evaluate((element) => {
    element.dataset.reactCopy =
      '<span data-injected-copy="true">not original copy</span>';
  });
  const select = page.locator("[data-landing-framework]");
  for (let repeat = 0; repeat < 2; repeat += 1) {
    await select.selectOption("angular");
    await expect(copy).toHaveText(
      (await copy.getAttribute("data-angular-copy")) ?? ""
    );
    await select.selectOption("react");
    await expect(copy).toHaveText(originalText);
    expect(
      await emphasis.evaluate(
        (element) => element === document.querySelector(".hero__sub em")
      )
    ).toBe(true);
    await expect(page.locator("[data-injected-copy]")).toHaveCount(0);
  }
  await page.goBack();
  await expect(select).toHaveValue("angular");
  await page.goForward();
  await expect(select).toHaveValue("react");
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent("pageshow"))
  );
  expect(await emphasis.evaluate((element) => element.isConnected)).toBe(true);
});

test("malformed landing and documentation options stay on the site", async ({
  page,
}) => {
  const invalid = "/attacker.invalid";
  await page.goto("/?framework=angular");
  await page.locator("[data-landing-framework]").evaluate((select, value) => {
    select.append(new Option("Unsupported", value));
  }, invalid);
  await page.locator("[data-landing-framework]").selectOption(invalid);
  await expect(page).toHaveURL(`${DOCS_URL}/?framework=react`);
  await expect(page.locator("[data-landing-framework]")).toHaveValue("react");
  // The page that opens stores the framework it shows.
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem("adapttable-framework"))
    )
    .toBe("react");
  await expect(page.locator('a[href^="//attacker.invalid"]')).toHaveCount(0);
  await page.goto("/angular/sorting/");
  await page
    .locator(SWITCH)
    .first()
    .evaluate((select, value) => {
      select.append(new Option("Unsupported", value));
    }, invalid);
  await page.locator(SWITCH).first().selectOption(invalid);
  await expect(page).toHaveURL(`${DOCS_URL}/react/sorting/`);
  await expect(page.locator(SWITCH).first()).toHaveValue("react");
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem("adapttable-framework"))
    )
    .toBe("react");
});

test("Vue docs expose all published guides and supported counterparts", async ({
  page,
}) => {
  await page.goto("/react/api/");
  await page.locator(SWITCH).first().selectOption("vue");
  await expect(page).toHaveURL(`${DOCS_URL}/vue/api/`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Vue table API reference"
  );
  await expect(page.locator("main .sl-markdown-content")).toContainText(
    "public packages"
  );
  await expect(page.locator("main .sl-markdown-content")).toContainText(
    "are published on npm"
  );
  await expect(
    page.locator(
      '#starlight__sidebar a[href^="/react/"], #starlight__sidebar a[href^="/angular/"]'
    )
  ).toHaveCount(0);
  for (const slug of [
    "ant-design-vue",
    "ark-ui",
    "bootstrap-vue-next",
    "element-plus",
    "headless-ui",
    "naive-ui",
    "nuxt-ui",
    "quasar",
    "reka-ui",
    "shadcn-vue",
    "vuestic-ui",
    "vuetify",
    "features",
    "assistant",
    "summary-row",
    "column-menu",
    "navigation",
    "actions",
    "specialized",
  ]) {
    await expect(
      page.locator(`#starlight__sidebar a[href="/vue/${slug}/"]`)
    ).toHaveCount(1);
  }
  await expect(
    page.locator('#starlight__sidebar a[href="/vue/api/"]')
  ).toHaveCount(1);
  await openNavigation(page);
  await expect(
    page.getByRole("link", { name: "Live demo", exact: true }).first()
  ).toHaveAttribute("href", "/vue/demo/");
  await openNavigation(page);
  await page
    .locator('#starlight__sidebar a[href="/vue/getting-started/"]')
    .click();
  await expect(page).toHaveURL(`${DOCS_URL}/vue/getting-started/`);
  await page.goBack();
  await expect(page).toHaveURL(`${DOCS_URL}/vue/api/`);
  await expect(page.locator(SWITCH).first()).toHaveValue("vue");
  await page.goto("/react/filtering/");
  await page.locator(SWITCH).first().selectOption("vue");
  await expect(page).toHaveURL(`${DOCS_URL}/vue/filtering/`);
  await expect(page.locator("[data-framework-notice]")).toHaveCount(0);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${ORIGIN}/vue/filtering/`
  );
});
