import { nextTick } from "vue";

async function settle(): Promise<void> {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 20));
  await nextTick();
}

async function press(target: HTMLElement, key: string): Promise<void> {
  target.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })
  );
  await settle();
}

/**
 * Ark UI's listboxes and menus keep focus on their content and point at the
 * highlighted item with `aria-activedescendant`. A keyboard user moves the
 * highlight with Home and the arrow keys and chooses with Enter; this does the
 * same.
 */
export async function chooseWithKeyboard(item: HTMLElement): Promise<void> {
  const content = item.closest<HTMLElement>(
    '[data-part="content"], [role="listbox"], [role="menu"]'
  );
  if (!content)
    throw new Error("The item is not inside an Ark UI content part");
  content.focus();
  await settle();
  const total = content.querySelectorAll(
    '[role="option"], [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]'
  ).length;
  if (!item.hasAttribute("data-highlighted")) await press(content, "Home");
  for (let step = 0; step <= total; step++) {
    if (item.hasAttribute("data-highlighted")) break;
    await press(content, "ArrowDown");
  }
  if (!item.hasAttribute("data-highlighted"))
    throw new Error(`Could not highlight ${item.textContent ?? "the item"}`);
  await press(content, "Enter");
}

/** The open Ark UI option or menu item whose own text is `label`. */
export function itemByText(label: string, root: ParentNode = document) {
  const item = [
    ...root.querySelectorAll<HTMLElement>(
      '[role="option"], [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]'
    ),
  ].find((node) => node.textContent?.trim() === label);
  if (!item) throw new Error(`Missing item ${label}`);
  return item;
}

/**
 * Ark UI's dismissable layers start listening for Escape and outside presses
 * a couple of animation frames after an overlay opens, as in a browser. A
 * test that dismisses an overlay it just opened waits for them first.
 */
export async function overlayReady(): Promise<void> {
  for (let frame = 0; frame < 3; frame++)
    await new Promise((resolve) => requestAnimationFrame(resolve));
  await nextTick();
}
