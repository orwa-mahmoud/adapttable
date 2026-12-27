import { expect, type Locator, type Page, test } from "@playwright/test";

import { builtAdapters, pathOf } from "../apps/showcase/matrix.mjs";
import { configureFeatureLab } from "./feature-lab";

/**
 * A row's menu gives the focus back to its button as it closes, unless what
 * was chosen in it opened something in the page: a dialog, a field. While a
 * menu is open, the focus stays where the reader puts it.
 */

const KITS = (["react", "angular", "vue"] as const).flatMap((framework) =>
  builtAdapters(framework).map((kit) => ({
    framework,
    key: kit.key,
    name: `${framework}/${kit.key}`,
    path: `${framework === "vue" ? "/vue" : ""}/${pathOf(kit)}/rows/?locale=en`,
    columns: `${framework === "vue" ? "/vue" : ""}/${pathOf(kit)}/columns/?locale=en`,
  }))
);

/** Longer than any kit takes to close a menu and settle the focus. */
const SETTLED_MS = 900;

const partOf = (name: string) => `[data-adapttable-part="${name}"]`;

/** The same button, found by its row: a choice may add a row or move one. */
async function inItsRow(page: Page, trigger: Locator): Promise<Locator> {
  await expect(trigger).toBeVisible();
  const [row, part] = await trigger.evaluate((element) => [
    element.closest("[data-row-id]")!.getAttribute("data-row-id"),
    element.dataset.adapttablePart!,
  ]);
  return page.locator(`[data-row-id="${row}"] ${partOf(part!)}:visible`);
}

/** Adds a field to the page that takes the focus once an entry is chosen. */
const answerWithField = (page: Page, entries: string) =>
  page.evaluate((selector) => {
    const field = document.createElement("input");
    field.id = "host-field";
    field.style.cssText = "position:fixed;top:0;left:0;z-index:99999";
    document.body.append(field);
    const answer = (event: Event) => {
      if (event instanceof KeyboardEvent && event.key !== "Enter") return;
      if (!(event.target as Element).closest(selector)) return;
      setTimeout(() => field.focus(), 0);
    };
    window.addEventListener("click", answer, { capture: true });
    window.addEventListener("keydown", answer, { capture: true });
  }, entries);

/** Opens the menu and chooses its first entry that can be chosen. */
async function choose(
  page: Page,
  trigger: Locator,
  entry: Locator,
  by: "mouse" | "keyboard"
): Promise<void> {
  await trigger.evaluate((element) =>
    element.scrollIntoView({ block: "center", behavior: "instant" })
  );
  if (by === "mouse") {
    await trigger.click();
    await entry.click();
    return;
  }
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(entry).toBeVisible();
  // Some menus take the focus as they open. Others are a Tab or an arrow away.
  const inMenu = page.locator(
    `[role="menuitem"]:focus, ${partOf("action-button")}:focus, [role="menu"][aria-activedescendant]:focus`
  );
  // A menu that is still opening takes the focus a little later.
  await page.waitForTimeout(600);
  for (const key of ["ArrowDown", "Tab"]) {
    if ((await inMenu.count()) > 0) break;
    await page.keyboard.press(key);
  }
  await expect(inMenu).toHaveCount(1);
  await page.keyboard.press("Enter");
}

/** The control holds the focus, or something inside it does, and keeps it. */
async function expectSettledFocus(page: Page, on: Locator): Promise<void> {
  const holds = () =>
    on.evaluate((element) => element.contains(document.activeElement));
  await expect.poll(holds).toBe(true);
  await page.waitForTimeout(SETTLED_MS);
  expect(await holds()).toBe(true);
}

for (const kit of KITS) {
  for (const by of ["mouse", "keyboard"] as const) {
    for (const answer of ["nothing", "a field"] as const) {
      test(`${kit.name}: a row action by ${by} that opens ${answer}`, async ({
        page,
      }) => {
        await page.goto(kit.path);
        const trigger = await inItsRow(
          page,
          page.locator(`${partOf("row-actions-trigger")}:visible`).first()
        );
        if (answer === "a field") {
          await answerWithField(
            page,
            `${partOf("action-button")}, [role="menuitem"]`
          );
        }
        const entry = page
          .locator(
            `[role="menuitem"]:visible, ${partOf("action-button")}:visible`
          )
          .first();
        await choose(page, trigger, entry, by);
        await expectSettledFocus(
          page,
          answer === "a field" ? page.locator("#host-field") : trigger
        );
      });
    }
  }
}

for (const kit of KITS.filter(({ framework }) => framework === "react")) {
  for (const answer of ["nothing", "a field"] as const) {
    test(`${kit.name}: a move to another group that opens ${answer}`, async ({
      page,
    }) => {
      await page.goto("/all-options/");
      const demo = page.locator("#demo");
      await expect(demo.locator("[data-stagger]").first()).toBeVisible();
      await page.getByTestId(`adapter-${kit.key}`).click();
      await expect(
        demo.locator(`[data-adapter="${kit.key}"] [data-stagger]`).first()
      ).toBeVisible();
      await configureFeatureLab(page, "row structure", "Grouped");
      await configureFeatureLab(page, "reorder", "On");
      const trigger = await inItsRow(
        page,
        demo.locator(partOf("row-move-menu-trigger")).first()
      );
      if (answer === "a field") {
        await answerWithField(
          page,
          `${partOf("row-move-confirmation")} button`
        );
      }
      await choose(
        page,
        trigger,
        page.locator(`${partOf("row-move-menu-item")}:visible`).first(),
        "mouse"
      );
      await page
        .locator(`${partOf("row-move-confirmation")}:visible`)
        .getByRole("button", { name: "Move" })
        .click();
      await expectSettledFocus(
        page,
        answer === "a field" ? page.locator("#host-field") : trigger
      );
    });
  }
}

for (const kit of KITS) {
  test(`${kit.name}: the Columns menu leaves the focus where the reader puts it`, async ({
    page,
  }) => {
    await page.goto(kit.columns);
    const trigger = page.locator(partOf("column-menu-button")).first();
    await expect(trigger).toBeVisible();
    // A menu may take the focus in its first frames. The reader then moves to
    // its last column, and stays there.
    await page.evaluate((selector) => {
      let frames = 0;
      const watch = () => {
        const last = [
          ...document.querySelectorAll<HTMLElement>(selector),
        ].findLast((button) => button.checkVisibility());
        if (last) frames += 1;
        if (frames >= 3) last?.focus();
        if (last && document.activeElement === last) last.id = "readers-place";
        else requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    }, partOf("column-menu-more"));
    await trigger.press("Enter");
    const place = page.locator("#readers-place");
    await expect(place).toBeFocused();
    await page.waitForTimeout(SETTLED_MS);
    await expect(place).toBeFocused();
    // Nor does the list's scrolling move it.
    await page
      .locator(partOf("column-menu-item"))
      .first()
      .evaluate((element) => element.scrollIntoView({ block: "start" }));
    await page.waitForTimeout(300);
    await expect(place).toBeFocused();
  });
}
