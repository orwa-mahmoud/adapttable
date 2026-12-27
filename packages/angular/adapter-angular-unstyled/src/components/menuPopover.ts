/**
 * The toolbar menus' disclosure: a trigger and a panel that closes on an
 * outside press or Escape, hands focus back to the trigger on Escape, and
 * sits under its trigger inside the viewport. Native is this kit's kit, so
 * the popover is its own.
 */
import { isComposingKey } from "@adapttable/angular/adapter";
import {
  afterRenderEffect,
  effect,
  type Injector,
  type Signal,
  signal,
} from "@angular/core";

import { OVERLAY_Z, placeOverlayBelowTrigger } from "./overlayPlacement";

/** The fixed panel's own style; the look stays with the host's CSS. */
export const MENU_PANEL_STYLE: Readonly<Record<string, string>> = {
  position: "fixed",
  "z-index": String(OVERLAY_Z),
  margin: "0",
  "min-inline-size": "0",
  "overflow-y": "auto",
};

/** A toolbar menu's open state and the elements it watches. */
export interface MenuPopover {
  /** Whether the panel shows. */
  readonly open: Signal<boolean>;
  /** Open or close the panel. */
  readonly toggle: () => void;
  /** Close the panel. */
  readonly close: () => void;
}

/**
 * A toolbar menu's disclosure over three elements: the wrapper (a press
 * inside it is not outside), the trigger (Escape returns focus to it) and
 * the panel (placed under the trigger while open).
 */
export function menuPopover(
  elements: {
    readonly root: () => HTMLElement | undefined;
    readonly trigger: () => HTMLElement | undefined;
    readonly panel: () => HTMLElement | undefined;
  },
  injector: Injector
): MenuPopover {
  const open = signal(false);
  const close = (): void => {
    open.set(false);
  };

  effect(
    (onCleanup) => {
      if (!open()) return;
      // A press, or a click of the keyboard's that no press comes before:
      // another menu opened by Enter takes this one's place.
      const onDown = (event: MouseEvent): void => {
        // In a shadow root the page sees the host as the target.
        const target = event.composedPath()[0] as Node;
        if (!target.isConnected) return;
        if (elements.root()?.contains(target)) return;
        close();
      };
      const onKey = (event: KeyboardEvent): void => {
        if (
          event.key !== "Escape" ||
          event.defaultPrevented ||
          isComposingKey(event)
        )
          return;
        close();
        elements.trigger()?.focus();
      };
      document.addEventListener("mousedown", onDown);
      document.addEventListener("click", onDown);
      document.addEventListener("keydown", onKey);
      onCleanup(() => {
        document.removeEventListener("mousedown", onDown);
        document.removeEventListener("click", onDown);
        document.removeEventListener("keydown", onKey);
      });
    },
    { injector }
  );

  afterRenderEffect(
    (onCleanup) => {
      if (!open()) return;
      const panel = elements.panel();
      const trigger = elements.trigger();
      if (!panel || !trigger) return;
      const dir = getComputedStyle(trigger).direction === "rtl" ? "rtl" : "ltr";
      const place = (): void => {
        placeOverlayBelowTrigger(panel, trigger, dir);
      };
      place();
      // Without the API the window's resize and scroll still move it.
      const observer =
        typeof ResizeObserver === "undefined"
          ? undefined
          : new ResizeObserver(place);
      observer?.observe(panel);
      observer?.observe(trigger);
      window.addEventListener("resize", place);
      window.addEventListener("scroll", place, true);
      onCleanup(() => {
        observer?.disconnect();
        window.removeEventListener("resize", place);
        window.removeEventListener("scroll", place, true);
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
