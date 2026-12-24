import { expect, type Locator, type Page, test } from "@playwright/test";

import { makeBigList } from "../apps/showcase/src/shared/scaleScenario";
import {
  WINDOW_ROW_THRESHOLDS,
  type WindowBinding,
} from "../packages/shared/core/src/virtual/windowDefault";

/** A scale page, and the binding whose measured window counts it follows. */
interface ScalePage {
  readonly binding: string;
  readonly key: WindowBinding;
  readonly route: string;
}

const pages: readonly ScalePage[] = [
  { binding: "React", key: "react", route: "/mantine/scale/" },
  { binding: "Vue", key: "vue", route: "/vue/unstyled/scale/" },
  { binding: "Angular", key: "angular", route: "/angular-cdk/scale/" },
];

/** Rows for a layout with no measured count: it draws them all. */
const DIRECT_ROWS = 1000;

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

/**
 * Scroll to the end of the rows. A bounded table scrolls its own box, which is
 * the cards list on an Angular phone; an unbounded one scrolls with the page.
 */
async function scrollSurface(page: Page): Promise<void> {
  const box = page.locator('[data-adapttable-part="scroll-box"]');
  const target =
    (await box.count()) > 0
      ? box
      : page.locator('[data-adapttable-part="cards"]');
  await target.evaluate((node) => {
    node.scrollTop = node.scrollHeight;
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: "instant",
    });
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
      const threshold =
        WINDOW_ROW_THRESHOLDS[pageCase.key][mobile ? "mobile" : "desktop"];
      const above = threshold ?? DIRECT_ROWS;
      const below = above - 1;
      await page.goto(`${pageCase.route}?rows=${below}&all=1&virtualize=auto`);
      const entries = page.locator(`[data-adapttable-part="${item}"]`);
      await expect(entries).toHaveCount(below);

      await page.goto(`${pageCase.route}?rows=${above}&all=1&virtualize=auto`);
      if (threshold !== undefined) {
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

const automaticLoads = [
  {
    binding: "Vue",
    route: "/vue/unstyled/scale/",
    viewport: { width: 1280, height: 900 },
    rows: 1000,
    part: "row",
    chunk: /\/assets\/windowLoader-[^/]+\.js/,
  },
] as const;

function entriesOf(page: Page, part: string): Locator {
  return page.locator(`[data-adapttable-part="${part}"]`);
}

async function expectShortWindow(
  page: Page,
  part: string,
  total: number
): Promise<void> {
  const entries = entriesOf(page, part);
  await expect
    .poll(async () => {
      const mounted = await entries.count();
      return mounted > 0 && mounted < total;
    })
    .toBe(true);
}

for (const load of automaticLoads) {
  test(`${load.binding} draws a usable first screenful while the window chunk is delayed`, async ({
    page,
  }) => {
    await page.setViewportSize(load.viewport);
    let release = (): void => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(load.chunk, async (route) => {
      await gate;
      await route.continue();
    });
    await page.goto(
      `${load.route}?rows=${load.rows}&cols=10&all=1&virtualize=auto`
    );
    const entries = entriesOf(page, load.part);
    await expectShortWindow(page, load.part, load.rows);
    await expect(entries.first()).toBeVisible();
    // Search reads the whole list, not the rows drawn so far.
    const distant = makeBigList(load.rows)[load.rows - 100];
    if (!distant) throw new Error("missing scale row");
    const search = page.getByRole("searchbox", { name: "Search", exact: true });
    await search.fill(distant.email);
    await expect(entries).toHaveCount(1);
    await expect(entries.first()).toContainText(distant.name);
    await search.fill("zzz-no-such-person");
    await expect(entries).toHaveCount(0);
    await search.fill("");
    await expectShortWindow(page, load.part, load.rows);
    release();
    await expectShortWindow(page, load.part, load.rows);
  });

  test(`${load.binding} draws every row when the window chunk fails, then windows after reload`, async ({
    page,
  }) => {
    await page.setViewportSize(load.viewport);
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => {
      pageErrors.push(error.message);
    });
    await page.route(load.chunk, (route) => route.abort("failed"));
    await page.goto(
      `${load.route}?rows=${load.rows}&cols=10&all=1&virtualize=auto`
    );
    const entries = entriesOf(page, load.part);
    await expect(entries).toHaveCount(load.rows);
    await expect(entries.first()).toBeVisible();
    expect(pageErrors.join("\n")).not.toMatch(/unhandled/i);
    await page.unrouteAll({ behavior: "ignoreErrors" });
    await page.reload();
    await expectShortWindow(page, load.part, load.rows);
  });
}

test("Vue desktop automatic follows the breakpoint, a narrowing search and paging", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(
    "/vue/unstyled/scale/?rows=1000&cols=10&all=1&virtualize=auto"
  );
  await expectShortWindow(page, "row", 1000);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(entriesOf(page, "card")).toHaveCount(1000);

  await page.setViewportSize({ width: 1280, height: 900 });
  await expectShortWindow(page, "row", 1000);

  const person = makeBigList(1000)[900];
  if (!person) throw new Error("missing scale row");
  const search = page.getByRole("searchbox", { name: "Search", exact: true });
  await search.fill(person.email);
  const rows = entriesOf(page, "row");
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText(person.name);
  await search.fill("");
  await expectShortWindow(page, "row", 1000);

  await page.goto(
    "/vue/unstyled/scale/?rows=1000&cols=10&virtualize=auto&paged=1"
  );
  await expect(entriesOf(page, "row")).toHaveCount(25);
  await expect(
    page.getByRole("button", { name: "Next page", exact: true })
  ).toBeVisible();
});

test("Angular phone automatic stays direct across breakpoint, search and paging", async ({
  page,
}) => {
  const chunks: string[] = [];
  page.on("request", (request) => {
    if (/\/assets\/windowLoader-[^/]+\.js/.test(request.url())) {
      chunks.push(request.url());
    }
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/angular-cdk/scale/?rows=100&cols=10&all=1&virtualize=auto");
  await expect(entriesOf(page, "card")).toHaveCount(100);
  expect(chunks).toEqual([]);

  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(entriesOf(page, "row")).toHaveCount(100);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(entriesOf(page, "card")).toHaveCount(100);
  expect(chunks).toEqual([]);

  const person = makeBigList(100)[80];
  if (!person) throw new Error("missing scale row");
  const search = page.getByRole("searchbox", { name: "Search", exact: true });
  await search.fill(person.email);
  const cards = entriesOf(page, "card");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText(person.name);
  await search.fill("");
  await expect(cards).toHaveCount(100);

  await page.goto(
    "/angular-cdk/scale/?rows=100&cols=10&virtualize=auto&paged=1"
  );
  await expect(entriesOf(page, "card")).toHaveCount(25);
  await expect(
    page.getByRole("button", { name: "Next page", exact: true })
  ).toBeVisible();
  expect(chunks).toEqual([]);
});

test("Angular automatic reaches a distant row from the keyboard and Find", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const person = makeBigList(100)[80];
  if (!person) throw new Error("missing scale row");
  await page.goto(
    "/angular-cdk/scale/?rows=100&cols=10&all=1&virtualize=auto&nav=1"
  );
  await expect(entriesOf(page, "row")).toHaveCount(100);
  const first = page.locator('[data-grid-cell="0:0"]');
  await expect(first).toBeVisible();
  await first.focus();
  await page.keyboard.press("Control+End");
  await expect
    .poll(async () => {
      const address = await page
        .locator("[data-grid-cell]:focus")
        .getAttribute("data-grid-cell");
      return Number(address?.split(":")[0]);
    })
    .toBeGreaterThan(50);

  await page.locator('[data-adapttable-part="find-button"]').click();
  const input = page.locator('[data-adapttable-part="find-input"]');
  await input.fill(person.name);
  const match = page.locator("[data-cell-match]").first();
  await expect(match).toBeVisible();
  await expect(match).toContainText(person.name);
});
