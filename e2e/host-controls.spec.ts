import { expect, type Page, test } from "@playwright/test";

import {
  INVOICE_COUNT,
  LIST_ITEMS_PER_LINE,
} from "../apps/showcase/src/hostControls";

/**
 * Host-drawn controls and a custom layout, in every framework: the page's own
 * status select, sort control, search box and mode buttons drive the table
 * through its link, follow the assistant, and a list mode windows 2,000
 * invoices three to a line with keyboard movement.
 */
const PAGES = [
  { framework: "React", path: "/host-controls/" },
  { framework: "Vue", path: "/vue-host-controls/" },
  { framework: "Angular", path: "/angular-host-controls/" },
];

/** Fewer items than this means the list draws a window, not every row. */
const WINDOW_LIMIT = 200;

/** The table's cell text per rendered row, in column order. */
async function renderedCells(page: Page): Promise<string[][]> {
  return page
    .locator("[data-row-id]")
    .evaluateAll((rows) =>
      rows.map((row) =>
        [...row.querySelectorAll("td")].map(
          (cell) => cell.textContent?.trim() ?? ""
        )
      )
    );
}

const STATUS_COLUMN = 2;
const CUSTOMER_COLUMN = 1;
const DATE_COLUMN = 4;

function item(page: Page, index: number) {
  return page.locator(`[data-adapttable-item-index="${String(index)}"]`);
}

for (const { framework, path } of PAGES) {
  test.describe(`${framework} host-drawn controls`, () => {
    test("follow the assistant, write the URL and leave only the drawn filter in the popover", async ({
      page,
    }) => {
      await page.goto(path);
      await expect(page.locator("[data-row-id]").first()).toBeVisible();
      await expect
        .poll(() => page.evaluate(() => window.__hostControls !== undefined))
        .toBe(true);

      const results = await page.evaluate(async () => {
        const session = window.__hostControls;
        if (!session) throw new Error("the table attached no agent session");
        const filtered = await session.execute(
          "view.setFilters",
          { filters: { status: "unpaid" } },
          session.manifest().viewRevision,
          "t1"
        );
        const sorted = await session.execute(
          "view.setSort",
          { key: "date", dir: "desc" },
          session.manifest().viewRevision,
          "t2"
        );
        return [filtered.ok, sorted.ok];
      });
      expect(results).toEqual([true, true]);
      await expect(page.getByLabel("Status", { exact: true })).toHaveValue(
        "unpaid"
      );
      await expect(page.getByLabel("Sort by", { exact: true })).toHaveValue(
        "date"
      );
      await expect(
        page.getByRole("button", { name: "Descending" })
      ).toHaveAttribute("aria-pressed", "true");

      await expect
        .poll(async () =>
          (await renderedCells(page)).every(
            (cells) => cells[STATUS_COLUMN] === "unpaid"
          )
        )
        .toBe(true);
      const dates = (await renderedCells(page)).map(
        (cells) => cells[DATE_COLUMN] ?? ""
      );
      expect(dates.length).toBeGreaterThan(1);
      expect(dates).toEqual([...dates].sort((a, b) => b.localeCompare(a)));

      await page.getByLabel("Search invoices").fill("Acme");
      await expect
        .poll(() => new URL(page.url()).searchParams.get("q"))
        .toBe("Acme");
      await expect
        .poll(async () =>
          (await renderedCells(page)).every((cells) =>
            (cells[CUSTOMER_COLUMN] ?? "").startsWith("Acme")
          )
        )
        .toBe(true);
      const params = new URL(page.url()).searchParams;
      expect(params.get("f_status")).toBe("unpaid");
      expect(params.get("sortBy")).toBe("date");
      expect(params.get("sortDir")).toBe("desc");

      // The trigger's name carries the active count, so it is found by part.
      await page
        .locator('[data-adapttable-part="filters-button"]')
        .first()
        .click();
      const form = page
        .locator('[data-adapttable-part="filters-form"]')
        .first();
      await expect(form).toBeVisible();
      await expect(form).toContainText("Team");
      await expect(form).not.toContainText("Status");
    });

    test("draw a windowed list that moves focus by line, jumps to both ends and keeps the active row", async ({
      page,
    }) => {
      await page.goto(path);
      const list = page.getByRole("button", { name: "List", exact: true });
      await expect(list).toBeVisible();
      await list.click();
      await expect(list).toHaveAttribute("aria-pressed", "true");
      await expect(
        page.locator('[data-adapttable-part="view-body"]')
      ).toBeVisible();
      await expect(page.locator("thead")).toHaveCount(0);
      await expect
        .poll(() => new URL(page.url()).searchParams.get("view"))
        .toBe("list");

      const items = page.locator('[data-adapttable-part="view-item"]');
      await expect(items.first()).toBeVisible();
      expect(await items.count()).toBeLessThan(WINDOW_LIMIT);

      await item(page, 0).focus();
      await page.keyboard.press("ArrowDown");
      await expect(item(page, LIST_ITEMS_PER_LINE)).toBeFocused();
      await page.keyboard.press("ArrowRight");
      await expect(item(page, LIST_ITEMS_PER_LINE + 1)).toBeFocused();

      await page.keyboard.press("End");
      await expect(item(page, INVOICE_COUNT - 1)).toBeFocused();
      expect(await items.count()).toBeLessThan(WINDOW_LIMIT);

      await page.keyboard.press("Home");
      await expect(item(page, 0)).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(item(page, 0)).toHaveAttribute("aria-current", "true");
      await expect
        .poll(() => new URL(page.url()).searchParams.get("active"))
        .toBe("inv-0");
    });
  });
}
