/** The sessions of a kit's assistant sheet and shortcuts menu. */
import { createMenuNavigation, isComposingKey } from "@adapttable/core/binding";
import { type ShallowRef, shallowRef, watch } from "vue";

import { useScopeActivity } from "../store";
import type {
  TableAssistantMenuProps,
  TableAssistantSheetProps,
} from "./contracts";
import { assistantExampleIds } from "./exampleMenuIds";
import { shortcutsKeydown } from "./shortcutsKeydown";

/** The runtime props of a kit's shortcuts menu. @public */
export const ASSISTANT_MENU_PROPS: (keyof TableAssistantMenuProps)[] = [
  "label",
  "part",
  "className",
  "icon",
  "disabled",
  "items",
  "onSelect",
  "maxHeight",
];

/** What {@link useShortcutsMenu} hands a kit. @public */
export interface ShortcutsMenu {
  /** Whether the menu is shown. */
  readonly open: ShallowRef<boolean>;
  /** The control that opens the menu. */
  readonly trigger: ShallowRef<HTMLElement | null>;
  /** Closes the menu on Escape and hands focus back to its trigger. */
  readonly keydown: (event: KeyboardEvent) => void;
  /**
   * Begins one draw: whether a choice made in it still counts, or `null` while
   * the table is put away.
   */
  readonly draw: () => (() => boolean) | null;
  /** The same for a menu that is drawn before its table is on the page. */
  readonly ticket: () => () => boolean;
}

/**
 * Holds the assistant's shortcuts menu open and closed. New shortcuts, or a
 * table that is put away, close it.
 *
 * @param props - What the binding hands the kit's menu.
 * @returns The menu's session.
 *
 * @public
 */
export function useShortcutsMenu(
  props: TableAssistantMenuProps
): ShortcutsMenu {
  const active = useScopeActivity();
  const trigger = shallowRef<HTMLElement | null>(null);
  const open = shallowRef(false);
  let generation = 0;
  watch(
    // Read through functions: Vue runs a watcher of the ref itself for every
    // new list, whatever its ids.
    [
      () => active.value,
      () => props.disabled,
      () => assistantExampleIds(props.items),
      () => props.onSelect,
    ],
    () => {
      generation++;
      open.value = false;
    },
    { flush: "sync" }
  );
  const ticket = (): (() => boolean) => {
    const drawn = generation;
    return () => active.value && !props.disabled && drawn === generation;
  };
  return {
    open,
    trigger,
    // An Escape inside the menu never reaches the surface around the trigger.
    keydown: (event) => {
      if (event.key !== "Escape" || isComposingKey(event)) return;
      event.preventDefault();
      event.stopPropagation();
      open.value = false;
      trigger.value?.focus({ preventScroll: true });
    },
    draw: () => (active.value ? ticket() : null),
    ticket,
  };
}

/** What {@link useShortcutsList} hands a kit. @public */
export interface ShortcutsList extends Pick<ShortcutsMenu, "open" | "trigger"> {
  /** Receives the element of the menu's trigger. */
  readonly setTrigger: (element: HTMLElement | null) => void;
  /** Opens the menu or closes it, for a press on its trigger. */
  readonly toggle: () => void;
  /** Closes the menu; `restore` hands focus back to its trigger. */
  readonly close: (restore: boolean) => void;
  /** Moves through the entries, and closes the menu on Escape and Tab. */
  readonly keydown: (event: KeyboardEvent) => void;
  /**
   * Begins one draw: chooses an entry of it by id while it still counts, or
   * `null` while the table is put away.
   */
  readonly draw: () => ((id: string) => void) | null;
}

/**
 * The shortcuts menu of a library that brings no menu keys of its own: the
 * session of {@link useShortcutsMenu} with the shared menu navigation.
 *
 * @param props - What the binding hands the kit's menu.
 * @param onOpen - Runs when the menu opens, to focus its first entry.
 * @returns The menu's session.
 *
 * @public
 */
export function useShortcutsList(
  props: TableAssistantMenuProps,
  onOpen?: () => void
): ShortcutsList {
  const { open, trigger, draw } = useShortcutsMenu(props);
  const navigation = createMenuNavigation();
  watch(open, (expanded) => {
    navigation.reset();
    if (expanded) onOpen?.();
  });
  const close = (restore: boolean): void => {
    open.value = false;
    if (restore) trigger.value?.focus({ preventScroll: true });
  };
  return {
    open,
    trigger,
    setTrigger: (element) => {
      trigger.value = element;
    },
    toggle: () => {
      if (draw()?.()) open.value = !open.value;
    },
    close,
    keydown: (event) => shortcutsKeydown(event, navigation, close),
    draw: () => {
      const current = draw();
      return (
        current &&
        ((id) => {
          if (!current() || !props.items.some((item) => item.id === id)) return;
          close(false);
          props.onSelect(id);
        })
      );
    },
  };
}

/** What {@link useAssistantSheet} hands a kit. @public */
export interface AssistantSheet {
  /** False while the table is put away: the sheet is not drawn then. */
  readonly active: Readonly<ShallowRef<boolean>>;
  /** Asks the table to close the sheet. */
  readonly requestClose: () => void;
  /** Asks the table to close the sheet on an Escape nothing inside took. */
  readonly keydown: (event: KeyboardEvent) => void;
}

/**
 * Turns Escape and a press on the backdrop into one request to close the
 * assistant's sheet, which stays open until the table closes it.
 *
 * @param props - What the binding hands the kit's sheet.
 * @returns The sheet's session.
 *
 * @public
 */
export function useAssistantSheet(
  props: Pick<TableAssistantSheetProps, "open" | "onClose">
): AssistantSheet {
  const active = useScopeActivity();
  const requestClose = (): void => {
    if (active.value && props.open) props.onClose();
  };
  return {
    active,
    requestClose,
    keydown: (event) => {
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        isComposingKey(event)
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      requestClose();
    },
  };
}
