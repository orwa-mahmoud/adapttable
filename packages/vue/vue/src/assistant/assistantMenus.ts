/** The sessions of a kit's assistant sheet and shortcuts menu. */
import { isComposingKey } from "@adapttable/core/binding";
import { type ShallowRef, shallowRef, watch } from "vue";

import { useScopeActivity } from "../store";
import type {
  TableAssistantMenuProps,
  TableAssistantSheetProps,
} from "./contracts";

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
    [active, () => props.disabled, () => props.items, () => props.onSelect],
    () => {
      generation++;
      open.value = false;
    },
    { flush: "sync" }
  );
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
    draw: () => {
      if (!active.value) return null;
      const ticket = generation;
      return () => active.value && !props.disabled && ticket === generation;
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
