/**
 * Where the kits differ.
 *
 * The same table is drawn by thirty kits, and a control that is one element
 * in one kit is another in the next: a select is native or the kit's own
 * list, a filter surface is a popover, a drawer or a dialog, a pager button
 * has a part name or only a label. Every such difference is settled here,
 * once, so a feature's steps read the same for every kit.
 */
import { expect, type Locator } from "@playwright/test";

import { openAngularOptions } from "../../e2e/angular-kit";
import { vueChoiceTrigger, vueOption } from "../../e2e/vue-choice";
import { partSelector, type Stage } from "./stage";

/** One choice of a select: its value, and the label a reader sees. */
export interface Choice {
  readonly value: string;
  readonly label: string;
}

/** The table's rows. */
export const rows = (stage: Stage): Locator =>
  stage.demo.locator(partSelector("row"));

/** The row of one record. */
export const rowOf = (stage: Stage, id: string): Locator =>
  stage.demo.locator(`[data-row-id="${id}"]`).first();

/** A button of the demo, by its exact name. */
export const button = (stage: Stage, name: string): Locator =>
  stage.demo.getByRole("button", { name, exact: true }).first();

/** The table's search box: the part is the input, or holds it. */
export function searchBox(stage: Stage): Locator {
  const part = stage.demo.locator(partSelector("search")).first();
  return part
    .and(stage.page.locator("input"))
    .or(part.locator("input"))
    .or(stage.demo.getByRole("searchbox"))
    .first();
}

/**
 * The checkbox of a part that is one, or holds one: a native input, or a
 * button with the checkbox role.
 */
export function checkboxOf(stage: Stage, part: Locator): Locator {
  return part
    .and(stage.page.getByRole("checkbox"))
    .or(part.getByRole("checkbox"))
    .first();
}

/** The selection checkbox of the row at an index. */
export const rowCheckbox = (stage: Stage, index: number): Locator =>
  checkboxOf(
    stage,
    stage.demo.locator(partSelector("selection-cell")).nth(index)
  );

/** The checkbox in the header that selects the page. */
export const headerCheckbox = (stage: Stage): Locator =>
  checkboxOf(
    stage,
    stage.demo.locator(partSelector("selection-header")).first()
  );

/** A name that starts with these words, whatever a count adds after them. */
const startsWith = (words: string): RegExp =>
  new RegExp("^" + words.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`));

/**
 * The surface the Filters button opens, whatever the kit draws it with. Some
 * kits name it by its button, which adds the count of the active filters.
 */
export function filtersSurface(stage: Stage, name = "Filters"): Locator {
  return stage.page
    .locator(
      `${partSelector("filters-popover")}, ${partSelector("filters-panel")}`
    )
    .or(stage.page.getByRole("dialog", { name: startsWith(name) }))
    .filter({ visible: true })
    .first();
}

/**
 * Close the filter surface. Vue and Angular draw a Done button, found by the
 * label a reader sees; React's surface closes on Escape.
 */
export async function closeFilters(
  stage: Stage,
  surface: Locator
): Promise<void> {
  if (stage.kit.framework === "react") await stage.press("Escape", "Esc");
  else {
    await stage.click(
      surface.getByRole("button", { name: "Done", exact: true })
    );
  }
  await expect(surface).toBeHidden();
}

/** The surface the Columns button opens. */
export function columnMenu(stage: Stage): Locator {
  const { page } = stage;
  return page
    .locator(partSelector("column-menu-panel"))
    .or(page.getByRole("dialog", { name: "Columns", exact: true }))
    .or(page.getByRole("group", { name: "Columns", exact: true }))
    .filter({ visible: true })
    .first();
}

/** The button that goes to the next page. */
export const nextPage = (stage: Stage): Locator =>
  stage.part("page-next").first();

/**
 * An entry of an open menu, by its label: a menu item in most kits, a
 * button or a labelled control in the others.
 */
export function menuEntry(stage: Stage, label: string): Locator {
  const { page } = stage;
  return page
    .getByRole("menuitem", { name: label, exact: true })
    .or(page.getByRole("button", { name: label, exact: true }))
    .or(page.getByLabel(label, { exact: true }))
    .filter({ visible: true })
    .last();
}

/** The menu an entry sits in, or the entry where the menu has no role. */
export const menuOf = (entry: Locator): Locator =>
  entry
    .locator('xpath=ancestor::*[@role="menu" or @role="dialog"][1]')
    .or(entry)
    .first();

/** The button that opens or closes a row's detail. */
export const expander = (row: Locator): Locator =>
  row
    .locator(partSelector("expand-button"))
    .or(row.getByRole("button", { name: /^(Expand|Collapse) row$/ }))
    .first();

/**
 * Press a button that folds and unfolds something, and check the state it
 * has after.
 */
export async function toggle(
  stage: Stage,
  control: Locator,
  expanded: boolean
): Promise<void> {
  await stage.click(control);
  await expect(control).toHaveAttribute("aria-expanded", String(expanded));
}

/**
 * Do something that changes what the reader looks at, and check that its
 * text is another one after it.
 */
export async function changing(
  target: Locator,
  what: string,
  action: () => Promise<void>
): Promise<void> {
  const read = async (): Promise<string> =>
    (await target.allInnerTexts()).join("\n");
  const before = await read();
  await action();
  await expect
    .poll(read, { message: `${what} did not change` })
    .not.toBe(before);
}

/**
 * Wait until no list of options is on screen. A kit's list fades out after a
 * choice, and a select opened again during the fade has two lists.
 */
async function listsClosed(stage: Stage): Promise<void> {
  await expect(
    stage.page.getByRole("listbox").filter({ visible: true })
  ).toHaveCount(0);
}

/** Open a kit's own select, and find one of its options. */
async function openedOption(
  stage: Stage,
  control: Locator,
  label: string
): Promise<Locator> {
  const { page } = stage;
  if (stage.kit.framework === "angular") {
    const options = await openAngularOptions(control);
    return options.and(page.getByRole("option", { name: label, exact: true }));
  }
  if (stage.kit.framework === "vue") {
    const option = await vueOption(page, control, label);
    await stage.click(await vueChoiceTrigger(control));
    return option;
  }
  await stage.click(control);
  // Whatever the kit opens: a listbox, a menu, or Ant Design's own dropdown.
  return page
    .locator(
      '[role="listbox"]:visible, [role="menu"]:visible, .ant-select-dropdown:visible'
    )
    .last()
    .getByText(label, { exact: true })
    .first();
}

/**
 * Pick an option of a kit's select. A native select shows no list in a page
 * recording, so only its value changes; a kit's own list opens and is
 * clicked. The page keeps its place: the clip shows one fixed part of it.
 */
export async function choose(
  stage: Stage,
  control: Locator,
  choice: Choice
): Promise<void> {
  await stage.glide(control);
  if (
    await control.evaluate((element) => element instanceof HTMLSelectElement)
  ) {
    await control.selectOption(
      stage.kit.framework === "react" ? { label: choice.label } : choice.value
    );
    return;
  }
  const option = await openedOption(stage, control, choice.label);
  await stage.settle(option);
  await stage.click(option);
  await listsClosed(stage);
}

/**
 * The element that scrolls the rows: the table's scroll box in most kits,
 * Ant Design's own body or virtual list in its kits.
 */
export async function scroller(stage: Stage): Promise<Locator> {
  const candidates = stage.demo.locator(
    `${partSelector("scroll-box")}, .ant-table-body, .ant-table-tbody-virtual-holder`
  );
  const count = await candidates.count();
  for (let index = 0; index < count; index++) {
    const candidate = candidates.nth(index);
    const scrolls = await candidate.evaluate(
      (element) => element.scrollHeight > element.clientHeight + 1
    );
    if (scrolls) return candidate;
  }
  throw new Error("No element of the table scrolls its rows");
}
