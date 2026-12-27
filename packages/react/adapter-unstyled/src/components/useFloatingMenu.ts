import { floatMenu, type PlaceFloatingMenu } from "@adapttable/react/adapter";
import { type RefObject, useEffect, useRef } from "react";

/** Where an open `<details>` menu and its list go. */
export interface FloatingMenuRefs<TList extends HTMLElement> {
  /** Goes on the `<details>`. */
  readonly menuRef: RefObject<HTMLDetailsElement | null>;
  /** Goes on what it opens, which is `position: fixed`. */
  readonly listRef: RefObject<TList | null>;
}

/**
 * Float what a native `<details>` opens above the table, beside its summary,
 * while it is open: in its cell a short scroll box would clip it and the next
 * sticky cell would cover it. A press outside closes the menu.
 *
 * @param open - Whether the menu is open.
 * @param place - Puts the list beside the summary.
 * @param drawn - Names the list, for a menu that can swap it while open.
 * @returns The refs of the menu and its list.
 */
export function useFloatingMenu<TList extends HTMLElement = HTMLDivElement>(
  open: boolean,
  place: PlaceFloatingMenu,
  drawn?: unknown
): FloatingMenuRefs<TList> {
  const menuRef = useRef<HTMLDetailsElement>(null);
  const listRef = useRef<TList>(null);
  useEffect(() => {
    const menu = menuRef.current;
    const list = listRef.current;
    if (!open || !menu || !list) return undefined;
    return floatMenu(menu, list, place);
  }, [open, place, drawn]);
  return { menuRef, listRef };
}
