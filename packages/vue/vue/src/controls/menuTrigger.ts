/** The button that opens a menu, and the return of focus to it. */
import { type ShallowRef, shallowRef } from "vue";

/** What {@link useMenuTrigger} hands a kit. @public */
export interface MenuTrigger {
  /** The button, while it is on the page. */
  readonly trigger: ShallowRef<HTMLElement | null>;
  /** Receives the button's element. */
  readonly setTrigger: (element: HTMLElement | null) => void;
  /** Gives the button the focus, where it still is on the page. */
  readonly returnToTrigger: () => void;
}

/**
 * Keeps the button that opens a menu, to give it the focus when the menu
 * closes.
 *
 * @returns The button, its ref and the return of focus.
 *
 * @public
 */
export function useMenuTrigger(): MenuTrigger {
  const trigger = shallowRef<HTMLElement | null>(null);
  return {
    trigger,
    setTrigger: (element) => {
      trigger.value = element;
    },
    returnToTrigger: () => {
      if (trigger.value?.isConnected)
        trigger.value.focus({ preventScroll: true });
    },
  };
}
