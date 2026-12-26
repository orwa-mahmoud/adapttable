import {
  firstTabbable as firstStop,
  trapTab as trap,
} from "@adapttable/vue/adapter";

/**
 * BootstrapVue Next's overlays keep a zero-size `*-fallback-focus` stop for a
 * body with no controls; it is never a stop a reader tabs to.
 */
const FALLBACK_STOP = '[class*="-fallback-focus"]';

/** The panel's first control a reader can Tab to, if it has one. */
export function firstTabbable(panel: HTMLElement): HTMLElement | undefined {
  return firstStop(panel, FALLBACK_STOP);
}

/**
 * Keeps Tab and Shift+Tab cycling through a modal panel's own controls.
 * BootstrapVue Next's own trap is turned off where this runs: a body that
 * mounts lazily leaves the kit's zero-size fallback stop in its tab order.
 * Returns whether it moved focus.
 */
export function trapTab(event: KeyboardEvent, panel: HTMLElement): boolean {
  return trap(event, panel, FALLBACK_STOP);
}
