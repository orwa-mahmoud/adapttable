import { focusAfterRemoval, focusedElement } from "@adapttable/core/binding";

const part = (name: string): string => `[data-adapttable-part="${name}"]`;

/** Whether nothing on the page holds focus. */
const isLost = (): boolean => {
  const held = focusedElement();
  return held === null || held === document.body;
};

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
  const pressed = focusedElement()?.closest(control);
  if (!pressed) return;
  const surface = pressed.closest(SURFACE);
  const index = [...(surface ?? document).querySelectorAll(control)].indexOf(
    pressed
  );
  requestAnimationFrame(() => {
    if (!isLost()) return;
    focusAfterRemoval({
      root: surface?.isConnected ? surface : document,
      control,
      index,
      otherwise: [part(group), ...NEARBY],
    });
  });
}

/** What a row offers once its editors are gone, best first. */
const ROW_CONTROLS = [
  part("action-button"),
  part("row-actions-trigger"),
  "input,button,select,textarea,[tabindex]",
];

/**
 * Keep focus in the row a control or a field of its editor stands in. Call it
 * before the editor closes: focus then goes to the row's Edit button, else to
 * another control of the row.
 *
 * @param held - What holds focus now.
 */
export function keepRowFocus(held: Element | null): void {
  const row = held?.closest("[data-row-id]");
  if (!row) return;
  requestAnimationFrame(() => {
    if (!row.isConnected || !isLost()) return;
    focusAfterRemoval({
      root: row,
      control: part("row-edit-begin"),
      index: 0,
      otherwise: ROW_CONTROLS,
    });
  });
}
