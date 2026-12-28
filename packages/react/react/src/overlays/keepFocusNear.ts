/**
 * Focus for a control that goes away because it was pressed: a chip that is
 * removed, a view that is deleted, a bar that clears itself.
 */

import { focusedElement } from "@adapttable/core/binding";
import { type RefObject, useCallback, useLayoutEffect, useRef } from "react";

const CONTROLS =
  'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])';

/** Where focus may land when the group itself is gone. */
const AROUND = 'dialog,[role="dialog"],[data-adapttable-part="root"]';

/**
 * Call it as the control is pressed, before its state changes. If the control
 * is gone on the next frame and nothing else took focus, focus goes to the
 * next control of its group, else the one before it, else the nearest control
 * around the group.
 *
 * @param part - The part name of the group the control sits in.
 */
export function keepFocusNear(part: string): void {
  const pressed = focusedElement();
  if (!(pressed instanceof HTMLElement)) return;
  const group = pressed.closest(`[data-adapttable-part="${part}"]`);
  if (!group) return;
  const around = [
    ...(group.closest(AROUND) ?? document).querySelectorAll<HTMLElement>(
      CONTROLS
    ),
  ];
  const at = around.indexOf(pressed);
  const before = around.slice(0, Math.max(at, 0)).reverse();
  const after = around.slice(at + 1);
  const inGroup = (control: HTMLElement) => group.contains(control);
  const outside = (control: HTMLElement) => !group.contains(control);
  const next = [
    ...after.filter(inGroup),
    ...before.filter(inGroup),
    ...before.filter(outside),
    ...after.filter(outside),
  ];
  refocusOnceLost(() => next);
}

/**
 * {@link keepFocusNear} for a control that turns itself off, such as "undo"
 * with nothing left to undo, or that is drawn anew: focus goes to the control
 * after it in the panel or the table, else to the one before it.
 */
export function keepFocusAround(): void {
  const pressed = focusedElement();
  if (!(pressed instanceof HTMLElement)) return;
  const around = [
    ...(pressed.closest(AROUND)?.querySelectorAll<HTMLElement>(CONTROLS) ?? []),
  ];
  const at = around.indexOf(pressed);
  if (at === -1) return;
  const next = [
    pressed,
    ...around.slice(at + 1),
    ...around.slice(0, at).reverse(),
  ];
  refocusOnceLost(() => next);
}

/**
 * {@link keepFocusNear} for a control inside one of several alike parts, when
 * the part itself may be drawn anew: focus goes to the first control of the
 * part that then stands in its place.
 *
 * @param part - The part name.
 */
export function keepFocusInPlace(part: string): void {
  const own = `[data-adapttable-part="${part}"]`;
  const place = focusedElement()?.closest(own);
  const siblings = place?.parentElement;
  if (!place || !siblings) return;
  const at = [...siblings.querySelectorAll(own)].indexOf(place);
  refocusOnceLost(() => [
    ...(siblings
      .querySelectorAll(own)
      [at]?.querySelectorAll<HTMLElement>(CONTROLS) ?? []),
  ]);
}

/**
 * {@link keepFocusNear} for a control a kit may draw anew as it changes, such
 * as a pin that turns into a filled button: focus goes to the control of its
 * kind that then stands in its place.
 *
 * @param part - The part name of the control.
 */
export function keepFocusOnRedrawn(part: string): void {
  const own = `[data-adapttable-part="${part}"]`;
  const pressed = focusedElement()?.closest<HTMLElement>(own);
  const around = pressed?.closest(AROUND);
  if (!pressed || !around) return;
  const all = () => [...around.querySelectorAll<HTMLElement>(own)];
  const at = all().indexOf(pressed);
  refocusOnceLost(() => all().slice(at, at + 1));
}

/** What a row offers once its editors are gone, best first. */
const ROW_CONTROLS = [
  '[data-adapttable-part="row-edit-begin"]',
  '[data-adapttable-part="action-button"]',
  '[data-adapttable-part="row-actions-trigger"]',
  CONTROLS,
];

/** The row's controls, best first. */
const rowControls = (row: Element): HTMLElement[] =>
  ROW_CONTROLS.flatMap((controls) => [
    ...row.querySelectorAll<HTMLElement>(controls),
  ]);

/** What {@link useRowFocus} binds to a part of a row's form. */
interface RowFocusProps<TElement> {
  readonly ref: RefObject<TElement | null>;
  readonly onFocus: () => void;
  readonly onBlur: () => void;
}

/**
 * Keep the focus in the row when a part of its form goes away with the focus
 * in it, on a key, a press or once a save is done: focus goes to the row's Edit
 * button, else to another control of the row. A list a kit opened from the form
 * is part of it, wherever on the page it is drawn.
 *
 * @param active - Whether the element is part of a row's form.
 * @returns The props of that element.
 */
export function useRowFocus<TElement extends HTMLElement>(
  active = true
): RowFocusProps<TElement> {
  const ref = useRef<TElement | null>(null);
  // React passes on the focus events of what the form draws elsewhere too.
  const held = useRef(false);
  const onFocus = useCallback(() => {
    held.current = true;
  }, []);
  const onBlur = useCallback(() => {
    held.current = false;
  }, []);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!active || !element) return undefined;
    // This cleanup runs before the element leaves the page, so the focus is
    // still where it was.
    return () => {
      const row = element.closest("[data-row-id]");
      const inForm = held.current || element.contains(focusedElement());
      if (!row || !inForm) return;
      refocusOnceLost(() => rowControls(row));
    };
  }, [active]);
  return { ref, onFocus, onBlur };
}

/**
 * Keep the focus on a field whose button moves it one place, so pressing the
 * button again moves the same field on. Call it as the button is pressed. At
 * the end of its list the field moves the other way only, and that button
 * takes the focus.
 *
 * @param part - The part name of the field.
 * @param list - The part name of the list it moves in.
 * @param step - Which way it moves; the button for the other way is drawn on
 *   that side.
 */
export function keepFocusOnMoved(
  part: string,
  list: string,
  step: -1 | 1
): void {
  const own = `[data-adapttable-part="${part}"]`;
  const pressed = focusedElement();
  const field = pressed?.closest(own);
  const around = field?.closest(`[data-adapttable-part="${list}"]`);
  if (!pressed || !field || !around) return;
  const buttonsOf = (of: Element | undefined) => [
    ...(of?.querySelectorAll<HTMLButtonElement>("button") ?? []),
  ];
  const place = [...around.querySelectorAll(own)].indexOf(field) + step;
  const buttonsNow = buttonsOf(field);
  const at = buttonsNow.findIndex((button) => button === pressed);
  // The button for the other way may come or go with the place, on its side:
  // the pressed one keeps its distance from the far side.
  const fromEnd = buttonsNow.length - at;
  requestAnimationFrame(() => {
    const now = focusedElement();
    if (now !== null && now !== document.body && now !== pressed) return;
    // The field may be drawn anew in its new place.
    const buttons = buttonsOf(around.querySelectorAll(own)[place]);
    const same = step === -1 ? at : buttons.length - fromEnd;
    const next = [buttons[same], buttons[same - step], ...buttons].find(
      (button) => button?.disabled === false
    );
    if (next === undefined || next === now) return;
    next.focus();
  });
}

/**
 * On the next frame, focus the first of these that can take it, unless
 * something holds focus by then.
 *
 * @param controls - Where focus should go, best first, read on that frame.
 */
export function refocusOnceLost(controls: () => readonly HTMLElement[]): void {
  requestAnimationFrame(() => {
    const now = focusedElement();
    if (now !== null && now !== document.body && now.isConnected) return;
    for (const control of controls()) {
      if (!control.isConnected || !control.matches(CONTROLS)) continue;
      control.focus();
      if (focusedElement() === control) return;
    }
  });
}
