/** Disclosure state and scoped dismissal for NG-ZORRO toolbar popovers. */
import { eventOrigin, isComposingKey } from "@adapttable/angular/adapter";
import { effect, type Injector, type Signal, signal } from "@angular/core";

import { overlayContains, overlayEscapeHandled } from "./overlayPlacement";

/** The content's size; NG-ZORRO owns placement and stacking. */
export const MENU_PANEL_STYLE: Readonly<Record<string, string>> = {
  margin: "0",
  "min-inline-size": "0",
  "max-inline-size": "calc(100vw - 32px)",
  "max-block-size": "min(560px, calc(100vh - 48px))",
  "overflow-y": "auto",
};

/** A toolbar menu's controlled disclosure. */
export interface MenuPopover {
  readonly open: Signal<boolean>;
  readonly toggle: () => void;
  readonly close: () => void;
  /** Follow the popover when NG-ZORRO shows or closes it itself. */
  readonly visibleChange: (visible: boolean) => void;
}

/** Keep a parent open while the reader interacts with its own child portals. */
export function menuPopover(
  elements: {
    readonly root: () => HTMLElement | undefined;
    readonly trigger: () => HTMLElement | undefined;
    readonly panel: () => HTMLElement | undefined;
  },
  injector: Injector
): MenuPopover {
  const open = signal(false);
  let restoreFocus = false;
  const close = (): void => {
    open.set(false);
  };
  effect(
    (onCleanup) => {
      if (!open()) {
        if (restoreFocus) queueMicrotask(() => elements.trigger()?.focus());
        restoreFocus = false;
        return;
      }
      const recordEscape = (event: KeyboardEvent): void => {
        if (!isComposingKey(event)) restoreFocus = event.key === "Escape";
      };
      const pointerdown = () => {
        restoreFocus = false;
      };
      document.addEventListener("pointerdown", pointerdown, true);
      onCleanup(() =>
        document.removeEventListener("pointerdown", pointerdown, true)
      );
      document.addEventListener("keydown", recordEscape, true);
      onCleanup(() =>
        document.removeEventListener("keydown", recordEscape, true)
      );
      const root = elements.root();
      const panel = elements.panel();
      // A press, or a click of the keyboard's that no press comes before:
      // another menu opened by Enter takes this one's place.
      const onDown = (event: MouseEvent): void => {
        // In a shadow root the page sees the host as the target.
        const target = eventOrigin(event) as Node;
        if (
          !target.isConnected ||
          overlayContains(elements.root(), target) ||
          overlayContains(elements.panel(), target)
        )
          return;
        close();
      };
      const onKey = (event: KeyboardEvent): void => {
        if (
          event.key !== "Escape" ||
          isComposingKey(event) ||
          (overlayEscapeHandled(event) && event.target !== document.body)
        )
          return;
        event.stopPropagation();
        close();
        elements.trigger()?.focus();
      };
      // CDK handles Escape on body and prevents its default before document.
      // Listen on both surfaces so child controls go first, then this menu.
      root?.addEventListener("keydown", onKey);
      panel?.addEventListener("keydown", onKey);
      document.addEventListener("mousedown", onDown);
      document.addEventListener("click", onDown);
      document.addEventListener("keydown", onKey);
      onCleanup(() => {
        root?.removeEventListener("keydown", onKey);
        panel?.removeEventListener("keydown", onKey);
        document.removeEventListener("mousedown", onDown);
        document.removeEventListener("click", onDown);
        document.removeEventListener("keydown", onKey);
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
    visibleChange: (visible) => {
      // An Escape can reach the kit before the listeners on a new panel do.
      if (!visible) close();
    },
  };
}
