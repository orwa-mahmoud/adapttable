/** Native selects and Headless UI Listbox triggers share one locator. */
import type { Locator, Page } from "@playwright/test";

/**
 * A kit choice: a combobox, a native select, or a Headless UI Listbox
 * button. Headless UI 1.x exposes `aria-haspopup="listbox"` on a button,
 * not `role="combobox"`, so only buttons that open a listbox match.
 */
export function vueChoice(scope: Page | Locator, name?: string): Locator {
  const listboxTrigger = scope.locator('[aria-haspopup="listbox"]');
  if (name === undefined) return scope.getByRole("combobox").or(listboxTrigger);
  return scope
    .getByRole("combobox", { name, exact: true })
    .or(scope.getByRole("button", { name, exact: true }).and(listboxTrigger));
}

/** Kit selects whose wrapper, not the inner combobox, takes the press. */
const SELECT_ROOT =
  "xpath=ancestor::*[contains(concat(' ', normalize-space(@class), ' '), ' el-select ') or contains(concat(' ', normalize-space(@class), ' '), ' v-field ') or contains(concat(' ', normalize-space(@class), ' '), ' ant-select ')]";

/** What takes the press that opens `field`, a kit select. */
export async function vueChoiceTrigger(field: Locator): Promise<Locator> {
  const wrapper = field.locator(SELECT_ROOT).first();
  return (await wrapper.count()) > 0 ? wrapper : field;
}

/** The labelled option in the list that `field`, a kit select, opens. */
export async function vueOption(
  page: Page,
  field: Locator,
  option: string
): Promise<Locator> {
  // rc-select exposes only the options around the active one to assistive
  // tech; the visible Ant Design Vue list items carry their label as title.
  const antSelect = await field.evaluate(
    (element) => element.closest(".ant-select") !== null
  );
  return antSelect
    ? page
        .locator(".ant-select-dropdown .ant-select-item-option")
        .and(page.getByTitle(option, { exact: true }))
        .filter({ visible: true })
    : page.getByRole("option", { name: option, exact: true });
}

/**
 * Picks `option` in a Vue kit's select: `value` on a native select, or the
 * labelled option in the kit's own list.
 */
export async function chooseVueOption(
  page: Page,
  field: Locator,
  value: string,
  option: string
): Promise<void> {
  if (await field.evaluate((element) => element instanceof HTMLSelectElement)) {
    await field.selectOption(value);
    return;
  }
  const trigger = await vueChoiceTrigger(field);
  const choice = await vueOption(page, field, option);
  // A write that changes page height can move the wrapper. Finish positioning
  // the control before pressing it, so smooth page scroll cannot move it away
  // from the pointer between actionability and mousedown.
  await trigger.evaluate((element) =>
    element.scrollIntoView({ block: "center", behavior: "instant" })
  );
  await trigger.click();
  await choice.click();
}
