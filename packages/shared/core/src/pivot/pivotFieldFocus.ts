/**
 * Where the focus goes when a button of the pivot panel moves or removes the
 * field it belongs to.
 */
import { focusedElement } from "../utils/focusedElement";

const FIELD = '[data-adapttable-part="pivot-field"]';
const ZONE = '[data-adapttable-part="pivot-zone"]';

/**
 * Keep focus on the field a button of it moves, or where a removed one stood.
 * Call it as the button is pressed, before the configuration changes, and run
 * what it returns once the panel has drawn: the fields are drawn in place, so
 * the pressed button belongs to another field by then.
 *
 * @param step - How far the field moves in its zone; 0 when it is removed.
 * @param usable - What else in the zone takes the focus when no button can.
 * @returns Moves the focus, or `undefined` outside a field.
 *
 * @public
 */
export function followPivotField(
  step: -1 | 0 | 1,
  usable: string
): (() => void) | undefined {
  const pressed = focusedElement();
  const field = pressed?.closest(FIELD);
  const zone = field?.closest(ZONE);
  if (!pressed || !field || !zone) return undefined;
  const index = [...zone.querySelectorAll(FIELD)].indexOf(field) + step;
  const button = [...field.querySelectorAll<Element>("button")].indexOf(
    pressed
  );
  return () => {
    const held = focusedElement();
    if (held !== null && held !== document.body && held !== pressed) return;
    const fields = zone.querySelectorAll(FIELD);
    const next = fields[index] ?? fields[index - 1];
    const buttons = [...(next?.querySelectorAll("button") ?? [])];
    // At the end of its zone the field moves the other way only: that button
    // takes over, never the one that removes the field.
    const enabled = [buttons[button], buttons[button - step], ...buttons].find(
      (candidate) => candidate?.disabled === false
    );
    (enabled ?? zone.querySelector<HTMLElement>(usable))?.focus();
  };
}
