import { eventOrigin, isComposingKey } from "@adapttable/core/binding";
import { effect, type Injector, type Signal, signal } from "@angular/core";

/**
 * A toolbar menu's open state, and what opens and closes it.
 *
 * @public
 */
export interface MenuDisclosure {
  /** Whether the panel shows. */
  readonly open: Signal<boolean>;
  /** Open or close the panel. */
  readonly toggle: () => void;
  /** Close the panel. */
  readonly close: () => void;
}

/**
 * The elements a toolbar menu is made of, or `undefined` while one is not
 * drawn.
 *
 * @public
 */
export interface MenuElements {
  /** The wrapper: a press inside it is not outside. */
  readonly root: () => HTMLElement | undefined;
  /** The button: Escape gives the focus back to it. */
  readonly trigger: () => HTMLElement | undefined;
  /** The panel, wherever the kit draws it. */
  readonly panel: () => HTMLElement | undefined;
}

/**
 * The open state of a toolbar menu whose library brings none: a press
 * outside it, another menu opened by the keyboard, or Escape closes it. The
 * kit draws the panel and places it.
 *
 * @param elements - The menu's elements.
 * @param injector - The injector of the component that draws them.
 * @returns The state.
 *
 * @public
 */
export function menuDisclosure(
  elements: MenuElements,
  injector: Injector
): MenuDisclosure {
  const open = signal(false);
  const close = (): void => {
    open.set(false);
  };
  effect(
    (onCleanup) => {
      if (!open()) return;
      // A press, or a click of the keyboard's that no press comes before:
      // another menu opened by Enter takes this one's place.
      const outside = (event: MouseEvent): void => {
        // In a shadow root the page sees the host as the target.
        const target = eventOrigin(event) as Node;
        if (!target.isConnected) return;
        for (const part of [elements.root(), elements.panel()])
          if (part?.contains(target)) return;
        close();
      };
      const escape = (event: KeyboardEvent): void => {
        if (
          event.key !== "Escape" ||
          event.defaultPrevented ||
          isComposingKey(event)
        )
          return;
        event.preventDefault();
        close();
        elements.trigger()?.focus();
      };
      document.addEventListener("mousedown", outside);
      document.addEventListener("click", outside);
      document.addEventListener("keydown", escape);
      onCleanup(() => {
        document.removeEventListener("mousedown", outside);
        document.removeEventListener("click", outside);
        document.removeEventListener("keydown", escape);
      });
    },
    { injector }
  );
  return {
    open: open.asReadonly(),
    toggle: () => {
      open.update((value) => !value);
    },
    close,
  };
}
