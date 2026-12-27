import {
  type createMenuNavigation,
  focusedElement,
} from "@adapttable/core/binding";

/**
 * The keys of an assistant's shortcuts menu drawn in a kit's own surface:
 * arrows, Home, End and type-ahead move, Escape and Tab close. The menu's keys
 * go no further, so what lies under it keeps still.
 *
 * @param event - The key pressed inside the menu's surface.
 * @param navigation - The menu's navigation.
 * @param close - Closes the menu, and hands focus back when asked to.
 * @param itemSelector - Finds the menu's items in its surface.
 *
 * @public
 */
export function shortcutsKeydown(
  event: KeyboardEvent,
  navigation: ReturnType<typeof createMenuNavigation>,
  close: (restore: boolean) => void,
  itemSelector = '[role="menuitem"]'
): void {
  const panel = event.currentTarget;
  if (!(panel instanceof HTMLElement)) return;
  const items = [...panel.querySelectorAll<HTMLElement>(itemSelector)];
  const targets: readonly (Element | null)[] = items;
  const action = navigation.key(
    event,
    items.map((item) => ({
      label: item.textContent ?? "",
      disabled: item.matches(":disabled"),
    })),
    targets.indexOf(focusedElement(panel.ownerDocument))
  );
  if (!action) return;
  if (action.kind !== "close" || action.key !== "Tab") event.preventDefault();
  event.stopPropagation();
  if (action.kind === "close") close(action.key === "Escape");
  else items[action.index]?.focus({ preventScroll: true });
}
