/**
 * The toolbar menus' disclosure: a trigger and a panel that closes on an
 * outside press or Escape, hands focus back to the trigger on Escape, and
 * sits under its trigger inside the viewport. This adapter owns simple disclosure surfaces;
 * Aria supplies behavior only for its supported composites.
 */
import {
  type MenuDisclosure as MenuPopover,
  menuDisclosure,
  type MenuElements,
} from "@adapttable/angular/adapter";
import { afterRenderEffect, type Injector } from "@angular/core";

import { OVERLAY_Z, placeOverlayBelowTrigger } from "./overlayPlacement";

/** The fixed panel's own style; the look stays with the host's CSS. */
export const MENU_PANEL_STYLE: Readonly<Record<string, string>> = {
  position: "fixed",
  "z-index": String(OVERLAY_Z),
  margin: "0",
  "min-inline-size": "0",
  "overflow-y": "auto",
};

export type { MenuPopover };

/**
 * A toolbar menu's disclosure over three elements: the wrapper (a press
 * inside it is not outside), the trigger (Escape returns focus to it) and
 * the panel (placed under the trigger while open).
 */
export function menuPopover(
  elements: MenuElements,
  injector: Injector
): MenuPopover {
  const menu = menuDisclosure(elements, injector);
  afterRenderEffect(
    (onCleanup) => {
      if (!menu.open()) return;
      const panel = elements.panel();
      const trigger = elements.trigger();
      if (!panel || !trigger) return;
      const dir = getComputedStyle(trigger).direction === "rtl" ? "rtl" : "ltr";
      const place = (): void => {
        placeOverlayBelowTrigger(panel, trigger, dir);
      };
      place();
      window.addEventListener("resize", place);
      window.addEventListener("scroll", place, true);
      onCleanup(() => {
        window.removeEventListener("resize", place);
        window.removeEventListener("scroll", place, true);
      });
    },
    { injector }
  );

  return menu;
}
