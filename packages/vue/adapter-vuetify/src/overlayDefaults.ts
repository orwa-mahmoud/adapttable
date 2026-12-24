/**
 * How deep the table's overlays open from one another: a drawer, a menu in it,
 * and a list or a hint in that.
 */
const DEPTH = 3;

/** Vuetify's defaults for the overlays of a table, by component. */
export type OverlayDefaults = Record<string, Record<string, unknown>>;

function overlaysIn(attach: HTMLElement, depth: number): OverlayDefaults {
  if (depth === 0) return {};
  const inside = overlaysIn(attach, depth - 1);
  return {
    VDialog: { attach, ...inside },
    VMenu: { attach, ...inside },
    VTooltip: { attach },
  };
}

/**
 * Mounts every overlay of the table's controls in one element. Vuetify gives
 * what stands in a dialog or a menu the application's defaults again, and keeps
 * only those written under the dialog or the menu itself, so each level states
 * its own.
 *
 * @param attach - The element, or nothing for Vuetify's own place.
 * @returns The defaults to provide around the table.
 */
export function overlayDefaults(
  attach: HTMLElement | undefined
): OverlayDefaults | undefined {
  return attach && overlaysIn(attach, DEPTH);
}
