import { expect, type Page, test } from "@playwright/test";

import {
  ANGULAR_KITS,
  angularPart,
  checkAngularCheckbox,
  dismissTaigaDrawerBackdrop,
  expectAngularDrawerBackdrop,
  expectAngularSelection,
  openAngularOptions,
  selectAngularOption,
} from "./angular-kit";
import { expectMatchingRows } from "./table-total";

for (const kit of ANGULAR_KITS) {
  test.describe(kit.key, () => {
    /**
     * Each Angular kit's filtering page: the popover's fields and AND/OR
     * tree, chips, the URL, the drawer and header funnels.
     */

    const PAGE = `/${kit.key}/filtering/`;

    const part = (page: Page, name: string) => angularPart(kit, page, name);

    /** The Team column's text in every rendered row. */
    const teams = (page: Page) =>
      part(page, "row").evaluateAll((rows) =>
        rows.map(
          (row) =>
            row
              .querySelectorAll('[data-adapttable-part="cell"]')[1]
              ?.textContent?.trim() ?? ""
        )
      );

    test("builds each declared filter as a kit field in the popover", async ({
      page,
    }) => {
      await page.goto(PAGE);
      await part(page, "filters-button").click();
      const popover = part(page, "filters-popover");
      await expect(popover).toBeVisible();
      const labels = popover.locator('[data-adapttable-part="filter-label"]');
      await expect(labels).toHaveText([
        "Person",
        "Team",
        "Status",
        "Budget",
        "Start",
        "Allocation count",
        "Core team",
      ]);
      await expect(
        popover.getByRole("checkbox", { name: "Core" })
      ).toBeVisible();
      await expect(
        popover.locator('[data-adapttable-part="filter-tree"]')
      ).toHaveCount(1);
    });

    test("filters rows, shows a chip and writes the URL; the chip removes itself", async ({
      page,
    }) => {
      await page.goto(PAGE);
      await part(page, "filters-button").click();
      await checkAngularCheckbox(
        kit,
        part(page, "filters-popover").getByRole("checkbox", { name: "Core" })
      );
      await expectMatchingRows(page.locator(".mx-demo"), 3);
      expect(new Set(await teams(page))).toEqual(new Set(["Core"]));
      await expect(part(page, "chip").first()).toContainText("Team: Core");
      if (kit.key === "ng-zorro") {
        await expect(part(page, "filters-count")).toHaveAttribute("title", "1");
      } else {
        await expect(part(page, "filters-count")).toHaveText("1");
      }
      await expect(page).toHaveURL(/flt\.f_team=Core/);

      await page.keyboard.press("Escape");
      await part(page, "chip-remove").first().click();
      await expectMatchingRows(page.locator(".mx-demo"), 16);
      await expect(page).not.toHaveURL(/f_team/);
    });

    test("restores a filtered view from its link", async ({ page }) => {
      await page.goto(`${PAGE}?flt.f_team=Core&flt.atv=1`);
      await expectMatchingRows(page.locator(".mx-demo"), 3);
      await expect(part(page, "chip").first()).toContainText("Team: Core");
    });

    test("selects a filter inside the popover without dismissing its parent", async ({
      page,
    }) => {
      await page.goto(PAGE);
      const trigger = part(page, "filters-button");
      await trigger.click();
      const popover = part(page, "filters-popover");
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await expect(part(page, "filters-backdrop")).toHaveCount(0);
      const core = popover.getByRole("combobox", {
        name: "Core team",
        exact: true,
      });
      await selectAngularOption(core, { value: "true", label: "True" });
      await expectAngularSelection(kit, core, { value: "true", label: "True" });
      if (kit.key === "ng-zorro") await expect(core).toBeFocused();
      await expect(popover).toBeVisible();
      await expectMatchingRows(page.locator(".mx-demo"), 3);
      expect(new Set(await teams(page))).toEqual(new Set(["Core"]));
      await expect(page).toHaveURL(/flt\.f_core=true/);
      await page.keyboard.press("Escape");
      await expect(popover).toHaveCount(0);
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(trigger).toBeFocused();
    });

    if (kit.key === "ng-zorro") {
      test("Escape closes the nested select before its parent without changing the filter", async ({
        page,
      }) => {
        await page.goto(PAGE);
        const trigger = part(page, "filters-button");
        await trigger.click();
        const popover = part(page, "filters-popover");
        const core = popover.getByRole("combobox", {
          name: "Core team",
          exact: true,
        });
        const options = await openAngularOptions(core);
        await expect(options).toHaveCount(3);
        await core.press("Escape");
        await expect(options).toHaveCount(0);
        await expect(core).toHaveAttribute("aria-expanded", "false");
        await expect(core).toBeFocused();
        await expect(popover).toBeVisible();
        await expect(trigger).toHaveAttribute("aria-expanded", "true");
        await expectMatchingRows(page.locator(".mx-demo"), 16);
        await expect(page).not.toHaveURL(/f_core/);
        await core.press("Escape");
        await expect(popover).toHaveCount(0);
        await expect(trigger).toBeFocused();
      });
    }

    test("outside click dismisses the popover without changing its rows", async ({
      page,
    }) => {
      await page.goto(PAGE);
      const trigger = part(page, "filters-button");
      await trigger.click();
      await expect(part(page, "filters-popover")).toBeVisible();
      await page.getByRole("heading", { level: 1 }).click();
      await expect(part(page, "filters-popover")).toHaveCount(0);
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expectMatchingRows(page.locator(".mx-demo"), 16);
    });

    test("narrows through the AND/OR tree", async ({ page }) => {
      await page.goto(PAGE);
      await part(page, "filters-button").click();
      const tree = part(page, "filter-tree");
      await tree
        .locator('[data-adapttable-part="filter-tree-summary"]')
        .click();
      const addCondition = tree.getByRole("button", { name: "Add condition" });
      // A kit can reveal the tree by animating its panel open; the button is
      // clickable once the panel no longer clips it.
      await expect(addCondition).toBeInViewport({ ratio: 1 });
      await addCondition.click();
      const condition = tree.locator(
        '[data-adapttable-part="filter-tree-condition"]'
      );
      await condition
        .locator('[data-adapttable-part="filter-input"]')
        .fill("Sefa");
      await expect(part(page, "row")).toHaveCount(1);
      await expect(part(page, "row").first()).toContainText("Sefa Demir");
      await expect(part(page, "chip").first()).toContainText("Sefa");
    });

    test("opens a drawer that holds focus and closes on Escape", async ({
      page,
    }) => {
      await page.goto(PAGE);
      await page
        .getByRole("combobox", { name: "Filter layout", exact: true })
        .selectOption("drawer");
      await part(page, "filters-button").click();
      const drawer = part(page, "filters-panel");
      await expect(drawer).toBeVisible();
      await expectAngularDrawerBackdrop(kit, page, drawer);
      await expect
        .poll(() =>
          drawer.evaluate((panel) => panel.contains(document.activeElement))
        )
        .toBe(true);
      await page.keyboard.press("Escape");
      await expect(drawer).toHaveCount(0);
      await expect(part(page, "filters-button")).toBeFocused();
      if (kit.key === "taiga-ui") {
        await part(page, "filters-button").click();
        await expect(drawer).toBeVisible();
        await expectAngularDrawerBackdrop(kit, page, drawer);
        await drawer
          .getByRole("heading", { name: "Filters", exact: true })
          .click();
        await expect(drawer).toBeVisible();
        await dismissTaigaDrawerBackdrop(page, drawer);
        await expect(drawer).toHaveCount(0);
        await expect(part(page, "filters-button")).toBeFocused();
      }
    });

    test("filters one column from its header funnel", async ({ page }) => {
      await page.goto(PAGE);
      await page
        .getByRole("combobox", { name: "Filter layout", exact: true })
        .selectOption("header");
      const funnels = part(page, "filter-header-trigger");
      // Person, Team, Status, Timeline, Budget — every shown column with a filter.
      await expect(funnels).toHaveCount(5);
      await funnels.nth(1).click();
      await checkAngularCheckbox(
        kit,
        page.getByRole("checkbox", { name: "Core" })
      );
      await expectMatchingRows(page.locator(".mx-demo"), 3);
      expect(new Set(await teams(page))).toEqual(new Set(["Core"]));
    });

    test("opens a header funnel as a dialog named for its column", async ({
      page,
    }) => {
      await page.goto(PAGE);
      await page
        .getByRole("combobox", { name: "Filter layout", exact: true })
        .selectOption("header");
      await part(page, "filter-header-trigger").nth(1).click();
      const dialog = page.getByRole("dialog", { name: /Team/ });
      await expect(dialog).toBeVisible();
      await expect(
        dialog.getByRole("checkbox", { name: "Core", exact: true })
      ).toBeVisible();
    });

    if (kit.key === "ngx-bootstrap" || kit.key === "spartan") {
      test("keeps multiple checkbox choices open in its native header menu", async ({
        page,
      }) => {
        await page.goto(PAGE);
        await page
          .getByRole("combobox", { name: "Filter layout", exact: true })
          .selectOption("header");
        await part(page, "filter-header-trigger").nth(1).click();
        const core = page.getByRole("checkbox", { name: "Core", exact: true });
        const platform = page.getByRole("checkbox", {
          name: "Platform",
          exact: true,
        });
        await checkAngularCheckbox(kit, core);
        await expect(core).toBeChecked();
        await expect(platform).toBeVisible();
        await checkAngularCheckbox(kit, platform);
        await expect(platform).toBeChecked();
        await expectMatchingRows(page.locator(".mx-demo"), 7);
        expect(new Set(await teams(page))).toEqual(
          new Set(["Core", "Platform"])
        );
        await page.keyboard.press("Escape");
        await expect(core).toHaveCount(0);
        await expect(
          part(page, "filter-header-trigger").nth(1).getByRole("button")
        ).toBeFocused();
        await expectMatchingRows(page.locator(".mx-demo"), 7);
      });
    }
  });
}

test("unstyled filtersWith text widget without specs changes the rows and shows a chip", async ({
  page,
}) => {
  await page.goto("/unstyled/filtering/?locale=en&narrow=text");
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
