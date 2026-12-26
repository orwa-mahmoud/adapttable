import { expect, type Locator, type Page, test } from "@playwright/test";

import { builtAdapters } from "../apps/showcase/matrix.mjs";
import { ANGULAR_KITS } from "./angular-kit";
import { configureFeatureLab } from "./feature-lab";

/**
 * A server table asks for new rows with every key typed in a header filter.
 * The field the reader types in stays, with its focus, from the first key to
 * the answer, whether the rows are there, on their way or none matched.
 */

/** Opens a server table with its filters in the header. */
interface ServerTable {
  readonly name: string;
  readonly open: (page: Page) => Promise<Locator>;
}

const TABLES: readonly ServerTable[] = [
  ...builtAdapters("react").map((kit) => ({
    name: `react/${kit.key}`,
    async open(page: Page) {
      await page.goto("/all-options/?locale=en");
      const demo = page.locator("#demo");
      await expect(demo.locator("[data-stagger]").first()).toBeVisible();
      if (kit.key !== "mantine") {
        const tab = page.getByTestId(`adapter-${kit.key}`);
        await tab.scrollIntoViewIfNeeded();
        await tab.click();
      }
      await configureFeatureLab(page, "data source", "Backend");
      await configureFeatureLab(page, "filters container", "Header");
      return demo.locator(`[data-adapter="${kit.key}"]`);
    },
  })),
  ...ANGULAR_KITS.map((kit) => ({
    name: `angular/${kit.key}`,
    async open(page: Page) {
      await page.goto(
        `/angular-all-options/?kit=${kit.key}&mode=backend&filters=header&locale=en`
      );
      return page.locator("body");
    },
  })),
  ...builtAdapters("vue").map((kit) => ({
    name: `vue/${kit.key}`,
    async open(page: Page) {
      await page.goto(
        `/vue-all-options/?kit=${kit.key}&mode=backend&filters=header&locale=en`
      );
      return page.locator("body");
    },
  })),
];

/** Counts, frame by frame, how often the field is away or has lost focus. */
async function watchField(field: Locator): Promise<void> {
  await field.evaluate((element) => {
    const seen = { frames: 0, lost: 0 };
    Object.assign(globalThis, { fieldSeen: seen });
    const look = () => {
      seen.frames += 1;
      const box = element.getBoundingClientRect();
      if (
        !element.isConnected ||
        box.height === 0 ||
        !element.contains(document.activeElement)
      )
        seen.lost += 1;
      requestAnimationFrame(look);
    };
    look();
  });
}

const fieldSeen = (page: Page) =>
  page.evaluate(
    () =>
      (globalThis as unknown as { fieldSeen: { frames: number; lost: number } })
        .fieldSeen
  );

for (const table of TABLES) {
  test(`${table.name}: a header filter keeps its field while rows load`, async ({
    page,
  }) => {
    const scope = await table.open(page);
    const rows = scope.locator("tbody [data-row-id]");
    await expect(rows.first()).toBeVisible();
    await scope
      .getByRole("columnheader", { name: /Person/ })
      .first()
      .locator('[data-adapttable-part="filter-header-trigger"]')
      .click();
    const field = page
      .locator('[data-adapttable-part="filter-header-cell"]')
      .filter({ visible: true })
      .last()
      .getByRole("textbox")
      .first();
    await expect(field).toBeVisible();
    await field.click();
    await watchField(field);

    await page.keyboard.type("zzz", { delay: 60 });
    await expect(rows).toHaveCount(0);
    await expect(scope.locator("thead").first()).toBeVisible();
    for (let key = 0; key < 3; key += 1) {
      await page.keyboard.press("Backspace");
      await page.waitForTimeout(150);
    }
    await expect(rows.first()).toBeVisible();

    await expect(field).toBeFocused();
    // How many frames there were is the machine's speed; that there were some
    // is what makes the count of lost ones count.
    const { frames, lost } = await fieldSeen(page);
    expect(frames).toBeGreaterThan(0);
    expect(lost).toBe(0);
  });
}
