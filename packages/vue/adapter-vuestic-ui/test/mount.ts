import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import { afterEach } from "vitest";
import { createApp, nextTick, type VNodeChild } from "vue";
import { parse } from "vue/compiler-sfc";

const cleanups: (() => void)[] = [];
afterEach(() => cleanups.splice(0).forEach((cleanup) => cleanup()));
export function mount(render: () => VNodeChild) {
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp({ render });
  app.mount(root);
  let mounted = true;
  const unmount = () => {
    if (mounted) {
      app.unmount();
      root.remove();
      mounted = false;
    }
  };
  cleanups.push(unmount);
  return { root, unmount };
}
const require = createRequire(import.meta.url);

/**
 * Adds the adapter's own stylesheet to the document until the test ends.
 * Vuestic UI injects its component styles itself as the components render.
 */
export function installOwnedStyles(): void {
  const styles = parse(
    readFileSync(require.resolve("../src/DataTable.vue"), "utf8")
  ).descriptor.styles;
  if (
    styles.some(
      (style) =>
        style.src !== undefined ||
        style.scoped === true ||
        (style.lang !== undefined && style.lang !== "css")
    )
  )
    throw new Error("The adapter's stylesheet must be ordinary inline CSS.");
  const element = document.createElement("style");
  element.textContent = styles.map((style) => style.content).join("\n");
  document.head.append(element);
  cleanups.push(() => element.remove());
}

export function node<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}

/**
 * Picks a Vuestic UI select option the way a pointer does: the list selects
 * the option under the pointer, so the pointer moves onto it before the click.
 */
export function pickOption(option: HTMLElement): void {
  option.dispatchEvent(new MouseEvent("mouseenter"));
  option.dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
  option.click();
}

/** An option's own label, without the text of the icon a selected option shows. */
export function optionText(option: Element): string {
  return [...option.childNodes]
    .filter((child) => child.nodeType === Node.TEXT_NODE)
    .map((child) => child.textContent ?? "")
    .join("")
    .trim();
}

/**
 * Opens a Vuestic UI select's list from its focused combobox, as a keyboard
 * user does. A cell editor commits on Enter, so it opens with ArrowDown.
 */
export function openSelect(
  combobox: HTMLElement,
  key: "Enter" | "ArrowDown" = "Enter"
): void {
  combobox.focus();
  combobox.dispatchEvent(
    new KeyboardEvent("keydown", {
      key,
      bubbles: true,
      cancelable: true,
    })
  );
}

/** Lets the select's open state, its list and its positioning settle. */
async function settle(): Promise<void> {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
}

/**
 * Chooses an option of a Vuestic UI select by its label: opens the list from
 * the combobox and picks the option, wherever the list is mounted.
 */
export async function chooseOption(
  combobox: HTMLElement,
  label: string
): Promise<void> {
  openSelect(combobox);
  await settle();
  const option = [
    ...document.querySelectorAll<HTMLElement>(".va-select-option"),
  ].find((item) => optionText(item) === label);
  if (!option) throw new Error(`Missing option ${label}`);
  pickOption(option);
  await settle();
}

/** The adapter's confirmation, a Vuestic UI modal. */
export const CONFIRM_DIALOG =
  '.va-modal.adapttable-vuestic-ui-confirm[role="dialog"]';
/** A confirmation's footer buttons: cancel, then confirm. */
export const CONFIRM_BUTTONS = ".va-modal__footer button";
