/**
 * A Vue kit's overlays in a real browser: the filter popover, the filter
 * drawer and the header filter popup open above the table's sticky header and
 * pinned cells with nothing bleeding through, close on Escape back to their
 * trigger, and leave the console clean. Each kit's spec runs these scenarios.
 */
import { expect, type Locator, type Page } from "@playwright/test";

import { builtAdapters, pathOf } from "../apps/showcase/matrix.mjs";

const part = (name: string) => `.mx-demo [data-adapttable-part="${name}"]`;

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Points across a box, kept a few pixels inside its edges. */
function samples(box: Box) {
  const inset = 6;
  const xs = [inset, box.width / 2, box.width - inset].map((x) => box.x + x);
  const ys = [inset, box.height / 2, box.height - inset].map((y) => box.y + y);
  return xs.flatMap((x) => ys.map((y) => ({ x, y })));
}

/** Whether the element painted at each point is `surface` or inside it. */
function paintedBy(
  surface: Locator,
  points: readonly { x: number; y: number }[]
): Promise<boolean[]> {
  return surface.evaluate(
    (element, at) =>
      at.map(({ x, y }) => {
        const hit = document.elementFromPoint(x, y);
        return Boolean(hit && (element === hit || element.contains(hit)));
      }),
    points
  );
}

/** Every sampled point of `surface` paints `surface` itself, not the table under it. */
async function expectOnTop(page: Page, surface: Locator, name: string) {
  const box = await surface.boundingBox();
  const viewport = page.viewportSize();
  if (!box || !viewport) throw new Error(`${name}: no box or viewport`);
  const visible = samples(box).filter(
    ({ x, y }) => x >= 0 && y >= 0 && x < viewport.width && y < viewport.height
  );
  expect(visible.length, `${name}: points inside the viewport`).toBeGreaterThan(
    0
  );
  const painted = await paintedBy(surface, visible);
  expect(
    visible.filter((_, index) => !painted[index]),
    `${name}: points painted by something else`
  ).toEqual([]);
}

/**
 * The drawer's modal layers, not the table's sticky header, paint over the
 * header row beside the panel. A kit may lay a transparent positioner over its
 * backdrop, so the check is that nothing of the table is hit there.
 */
async function expectHeaderCovered(
  page: Page,
  panel: Locator,
  rtl: boolean,
  name: string
) {
  const header = await page.locator(part("header-row")).first().boundingBox();
  const drawer = await panel.boundingBox();
  if (!header || !drawer) throw new Error(`${name}: no header or drawer box`);
  const x = rtl
    ? Math.max(drawer.x + drawer.width + 20, header.x + 20)
    : Math.min(drawer.x - 20, header.x + header.width - 20);
  const [table] = await paintedBy(page.locator(part("root")).first(), [
    { x, y: header.y + header.height / 2 },
  ]);
  expect(table, `${name}: the table paints above the drawer's backdrop`).toBe(
    false
  );
}

/** Collects page errors and console errors from here on. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

/** Opens the kit's filtering page with the table's header under the toolbar. */
async function openFiltering(
  page: Page,
  route: string,
  locale: string,
  layout: "popover" | "drawer" | "header"
) {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`${route}?locale=${locale}&live=off`);
  await page
    .locator("select", { has: page.locator(`option[value="${layout}"]`) })
    .first()
    .selectOption(layout);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.locator(part("filters-button")).evaluate((element) =>
    window.scrollBy({
      top: element.getBoundingClientRect().top - 120,
      behavior: "instant",
    })
  );
}

/** Opens a surface from its focused trigger with the keyboard. */
async function openFrom(trigger: Locator, surface: Locator) {
  await trigger.focus();
  await trigger.press("Enter");
  await expect(surface).toBeVisible();
  await expect
    .poll(async () => (await surface.boundingBox())?.width ?? 0)
    .toBeGreaterThan(0);
  // Let an opening motion settle before reading what paints where.
  await surface.page().waitForTimeout(400);
}

/** Escape closes the surface and hands focus back to its trigger. */
async function closeWithEscape(trigger: Locator, surface: Locator) {
  await trigger.page().keyboard.press("Escape");
  await expect(surface).toBeHidden();
  await expect(trigger).toBeFocused();
}

export interface KitProofScenario {
  readonly name: string;
  readonly run: (fixtures: { page: Page }) => Promise<void>;
}

/** The filter popover or drawer, opened by keyboard in one locale. */
function filterSurfaceProof(
  key: string,
  route: string,
  locale: "en" | "ar",
  layout: "popover" | "drawer"
): KitProofScenario {
  const surfacePart =
    layout === "popover" ? "filters-popover" : "filters-panel";
  const name = `${key} ${layout} ${locale}`;
  return {
    name: `${key}: the filter ${layout} paints above the table and returns focus, ${locale}`,
    run: async ({ page }) => {
      const errors = watchErrors(page);
      await openFiltering(page, route, locale, layout);
      const trigger = page.locator(part("filters-button"));
      const surface = page.locator(`[data-adapttable-part="${surfacePart}"]`);
      await openFrom(trigger, surface);
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await expectOnTop(page, surface, name);
      if (layout === "drawer")
        await expectHeaderCovered(page, surface, locale === "ar", name);
      await closeWithEscape(trigger, surface);
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      expect(errors).toEqual([]);
    },
  };
}

/** A column header filter popup, opened by keyboard. */
function headerFilterProof(key: string, route: string): KitProofScenario {
  return {
    name: `${key}: a header filter popup paints above rows and pinned cells`,
    run: async ({ page }) => {
      const errors = watchErrors(page);
      await openFiltering(page, route, "en", "header");
      const funnel = page.locator(part("filter-header-trigger")).first();
      const popup = page.locator('[data-adapttable-part="filter-header-cell"]');
      await openFrom(funnel, popup);
      await expectOnTop(page, popup, `${key} header filter`);
      await closeWithEscape(funnel, popup);
      expect(errors).toEqual([]);
    },
  };
}

export function vueKitProofs(key: string): readonly KitProofScenario[] {
  const kit = builtAdapters("vue").find((entry) => entry.key === key);
  if (!kit) throw new Error(`${key} is not a built Vue adapter`);
  const route = `/vue/${pathOf(kit)}/filtering/`;
  return [
    filterSurfaceProof(key, route, "en", "popover"),
    filterSurfaceProof(key, route, "en", "drawer"),
    // Arabic opens the same surfaces from the other edge.
    filterSurfaceProof(key, route, "ar", "popover"),
    filterSurfaceProof(key, route, "ar", "drawer"),
    headerFilterProof(key, route),
  ];
}
