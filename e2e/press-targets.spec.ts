import { expect, type Locator, type Page, test } from "@playwright/test";

import { builtAdapters, featuresOf, pathOf } from "../apps/showcase/matrix.mjs";
import { angularPart } from "./angular-kit";

/**
 * What a press reaches, which no unit test can see: a chevron answers a press
 * just outside its glyph, and a group's card takes a finger and a long name.
 */

const KITS = (["react", "angular", "vue"] as const).flatMap((framework) =>
  builtAdapters(framework).map((kit) => ({
    framework,
    kit,
    name: `${framework}/${kit.key}`,
  }))
);
type Kit = (typeof KITS)[number];

/** A part of the page's first table. */
function part({ framework, kit }: Kit, page: Page, name: string): Locator {
  const root = page.locator('[data-adapttable-part="root"]').first();
  return framework === "angular"
    ? angularPart(kit, page, name, root)
    : root.locator(`[data-adapttable-part="${name}"]`);
}

const featurePage = ({ framework, kit }: Kit, slug: string) =>
  `${framework === "vue" ? "/vue" : ""}/${pathOf(kit)}/${slug}/?locale=en`;

/** The live demo grouped by team, with a checkbox on each group. */
const GROUPED_LIVE = {
  react: (key: string) => `/?kit=${key}&live.groupBy=team&locale=en`,
  angular: (key: string) => `/angular-main/?kit=${key}&grouping=on&locale=en`,
  vue: (key: string) => `/vue-main/?kit=${key}&grouping=on&locale=en`,
} as const;

/** The middle of a control, once it has stopped moving. */
async function middleOf(control: Locator): Promise<{ x: number; y: number }> {
  await control.scrollIntoViewIfNeeded();
  const box = (await control.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Half of 24 px, less one so the press is inside the area. */
const REACH = 11;

/** Where a press lands beside a chevron, from its middle. */
const BESIDE = [
  { side: "right", x: REACH, y: 0 },
  { side: "left", x: -REACH, y: 0 },
  { side: "top", x: 0, y: -REACH },
  { side: "bottom", x: 0, y: REACH },
] as const;

/** The pages with a chevron, and its part. */
const CHEVRONS = [
  { slug: "tree", toggle: "tree-toggle" },
  { slug: "grouping", toggle: "group-toggle" },
  { slug: "column-groups", toggle: "column-group-toggle" },
] as const;

for (const kit of KITS) {
  const slugs = new Set(featuresOf(kit.kit).map((feature) => feature.slug));
  for (const { slug, toggle } of CHEVRONS) {
    if (!slugs.has(slug)) continue;
    test(`${kit.name}: a press beside the ${toggle} chevron still toggles`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(featurePage(kit, slug));
      const chevron = part(kit, page, toggle).first();
      await expect(chevron).toBeVisible();
      for (const { side, x, y } of BESIDE) {
        const open = await chevron.getAttribute("aria-expanded");
        expect(open).toMatch(/^(true|false)$/);
        const at = await middleOf(chevron);
        await page.mouse.click(at.x + x, at.y + y);
        await expect(
          chevron,
          `a press ${String(REACH)} px to the ${side}`
        ).toHaveAttribute("aria-expanded", open === "true" ? "false" : "true");
      }
    });
  }
}

/** A finger's target, in pixels, less what a fraction of a pixel rounds away. */
const FINGER = 44 - 0.01;

/** What a press on a checkbox may hit: its label, or the box alone. */
const targetOf = (checkbox: Locator) =>
  checkbox.evaluate((box) => {
    const target =
      (box as HTMLInputElement).labels?.[0] ?? box.closest("label") ?? box;
    const { x, y, width, height } = target.getBoundingClientRect();
    return { x, y, width, height };
  });

/** The target once it stands still: a tick brings the selection bar above it. */
async function restingTargetOf(checkbox: Locator) {
  let last = await targetOf(checkbox);
  await expect
    .poll(
      async () => {
        const before = last;
        last = await targetOf(checkbox);
        return last.x === before.x && last.y === before.y;
      },
      { intervals: [100] }
    )
    .toBe(true);
  return last;
}

for (const kit of KITS) {
  test.describe(`${kit.name} at 390 px`, () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test("a finger beside a group card's checkbox selects the group", async ({
      page,
    }) => {
      await page.goto(GROUPED_LIVE[kit.framework](kit.kit.key));
      const card = part(kit, page, "group-card").first();
      await expect(card).toBeVisible();
      const checkbox = card.getByRole("checkbox").first();
      await expect(checkbox).not.toBeChecked();
      await checkbox.evaluate((box) => {
        (
          (box as HTMLInputElement).labels?.[0] ??
          box.closest("label") ??
          box
        ).scrollIntoView({
          block: "center",
          behavior: "instant",
        });
      });
      const { width, height } = await targetOf(checkbox);
      expect(width).toBeGreaterThanOrEqual(FINGER);
      expect(height).toBeGreaterThanOrEqual(FINGER);
      // Two pixels in from each side.
      for (const [across, down] of [
        [2, height / 2],
        [width - 2, height / 2],
        [width / 2, 2],
        [width / 2, height - 2],
      ] as const) {
        const checked = await checkbox.isChecked();
        const at = await restingTargetOf(checkbox);
        await page.mouse.click(at.x + across, at.y + down);
        await expect(checkbox).toBeChecked({ checked: !checked });
      }
    });

    test("a long group name wraps inside its card", async ({ page }) => {
      await page.goto(GROUPED_LIVE[kit.framework](kit.kit.key));
      const card = part(kit, page, "group-card").first();
      await expect(card).toBeVisible();
      const label = card
        .locator('[data-adapttable-part="group-label"]')
        .first();
      // The demo's own team names are short; the layout is what is under test.
      await label.evaluate((element) => {
        element.textContent = "customer-implementation-review-".repeat(6);
      });
      expect(
        await card.evaluate(
          (element) => element.scrollWidth - element.clientWidth
        )
      ).toBeLessThanOrEqual(1);
      const frame = (await card.boundingBox())!;
      const count = card
        .locator('[data-adapttable-part="group-count"]')
        .first();
      for (const inner of [label, count]) {
        const box = (await inner.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(frame.x - 1);
        expect(box.x + box.width).toBeLessThanOrEqual(
          frame.x + frame.width + 1
        );
      }
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth
        )
      ).toBeLessThanOrEqual(1);
    });
  });
}
