import { focusAfterRemoval } from "@adapttable/core/binding";

const part = (name: string): string => `[data-adapttable-part="${name}"]`;

/** The surface a control belongs to: focus stays inside it. */
const SURFACE = '[role="dialog"],[data-adapttable-part="root"]';

/** Where focus goes when nothing of its own group is left. */
const NEARBY = [
  '[data-adapttable-part="toolbar"]',
  "input,button,select,textarea,[tabindex]",
];

/**
 * Keep focus near a control that takes itself off the page. Call it as the
 * control is pressed: once the page is drawn without it, focus goes to the
 * part now in its place, else into the group, else to the surface's toolbar.
 * Focus that something else holds by then is left alone.
 *
 * @param kind - The part that goes away with the control, such as `chip`.
 * @param group - The part that lists them.
 */
export function keepFocusNear(kind: string, group: string): void {
  const control = part(kind);
  const pressed = document.activeElement?.closest(control);
  if (!pressed) return;
  const surface = pressed.closest(SURFACE);
  const index = [...(surface ?? document).querySelectorAll(control)].indexOf(
    pressed
  );
  requestAnimationFrame(() => {
    const held = document.activeElement;
    if (held !== null && held !== document.body) return;
    focusAfterRemoval({
      root: surface?.isConnected ? surface : document,
      control,
      index,
      otherwise: [part(group), ...NEARBY],
    });
  });
}
