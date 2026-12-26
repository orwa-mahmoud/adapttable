import { menuListKey } from "@adapttable/vue/adapter";

export {
  focusFirstMenuItem as focusFirstItem,
  focusMenuOnOpen as focusOnOpen,
  menuHost,
} from "@adapttable/vue/adapter";

/**
 * The menu keys of a list of Vuestic UI menu items, whose Enter and Space
 * both activate the focused item as a click. Returns whether the key was
 * handled.
 */
export function handleMenuKey(event: KeyboardEvent): boolean {
  return menuListKey(event, (key) => key === " " || key === "Enter");
}
