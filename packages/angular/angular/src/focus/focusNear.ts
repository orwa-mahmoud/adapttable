import {
  focusAfterRemoval,
  holdFocusThroughMove,
} from "@adapttable/core/binding";
import {
  afterNextRender,
  afterRenderEffect,
  effect,
  ElementRef,
  type Injector,
} from "@angular/core";

import { onBrowser } from "../hooks/platform";

const CONTROLS =
  'button:not(:disabled),input:not(:disabled),select:not(:disabled),[tabindex]:not([tabindex="-1"])';

/** Where focus may land when the group itself is gone. */
const AROUND =
  '[data-adapttable-part="filters-form"],[role="dialog"],[data-adapttable-part="root"]';

const partSelector = (name: string): string =>
  `[data-adapttable-part="${name}"]`;

/** What holds the focus; inside a shadow root, the element and not its host. */
function focusedElement(): Element | null {
  let held = document.activeElement;
  while (held?.shadowRoot?.activeElement) held = held.shadowRoot.activeElement;
  return held;
}

/**
 * Whether something on the page holds focus. A button that is disabled does
 * not: the browser is about to take the focus off it.
 */
function isHeld(): boolean {
  const held = focusedElement();
  return (
    held !== null &&
    held !== document.body &&
    held.isConnected &&
    !held.matches(":disabled")
  );
}

/** Where a control stands among those of its group. */
const placeIn = (group: Element, control: Element | null): number =>
  control ? [...group.querySelectorAll(CONTROLS)].indexOf(control) : -1;

/** Focus the control now in a place of a group, else the one before it. */
function focusPlace(group: Element, at: number): boolean {
  const left = group.querySelectorAll(CONTROLS).length;
  return (
    left > 0 &&
    focusAfterRemoval({
      root: group,
      control: CONTROLS,
      index: Math.min(at, left),
      otherwise: [CONTROLS],
    })
  );
}

/**
 * Keep the keyboard near a control that goes away because it was pressed: a
 * chip that is removed, a view that is deleted, a bar that clears itself. Call
 * it before the control's state changes. If the page is then drawn without the
 * control and nothing else took focus, focus goes to the control now in its
 * place, else the one before it, else the nearest place around the group. A
 * group inside another of its kind that goes away leaves it to the outer one.
 *
 * @param part - The part name of the group the control sits in.
 * @param injector - The caller's injector, whose next drawing is waited for.
 * @public
 */
export function keepFocusNear(part: string, injector: Injector): void {
  const pressed = focusedElement();
  const group = pressed?.closest(partSelector(part));
  if (!pressed || !group) return;
  const around = group.closest(AROUND) ?? document;
  const at = placeIn(group, pressed);
  const outer = group.parentElement?.closest(partSelector(part));
  const groupAt = outer
    ? placeIn(outer, group.querySelector(CONTROLS))
    : undefined;
  afterNextRender(
    () => {
      if (isHeld()) return;
      if (group.isConnected && focusPlace(group, at)) return;
      if (outer?.isConnected && focusPlace(outer, groupAt ?? 0)) return;
      // The group is gone, so there is no place in it to count from.
      focusAfterRemoval({
        root: around,
        control: CONTROLS,
        index: -1,
        otherwise: ["button:not(:disabled)", CONTROLS],
      });
    },
    { injector }
  );
}

/** Where a control stands in each part of the page around it, nearest first. */
function placesOf(control: Element): readonly (readonly [Element, number])[] {
  const places: [Element, number][] = [];
  let around = control.parentElement;
  while (around && around !== document.body) {
    places.push([around, Math.max(0, placeIn(around, control))]);
    around = around.parentElement;
  }
  return places;
}

/**
 * Focus a pressed control again, else the control that now stands in its
 * place, else the one before it.
 */
function focusBeside(
  pressed: Element,
  places: ReturnType<typeof placesOf>
): void {
  if (isHeld()) return;
  if (pressed.isConnected && pressed.matches(CONTROLS)) {
    (pressed as HTMLElement).focus();
    return;
  }
  places.some(([around, at]) => around.isConnected && focusPlace(around, at));
}

/** Where the focus was, and what stands in for it should that be gone. */
export interface FocusOrigin {
  /** What held the focus. */
  readonly element: HTMLElement;
  /** Its place in each part of the page around it. */
  readonly places: ReturnType<typeof placesOf>;
  /** The button of the open panel it was in. */
  readonly trigger: HTMLElement | null;
}

/** Remember what holds the focus as something opens over it. */
export function focusOrigin(): FocusOrigin | undefined {
  const element = focusedElement();
  if (!(element instanceof HTMLElement) || element === document.body)
    return undefined;
  const panel = element.closest('[role="dialog"],[role="menu"]');
  return {
    element,
    places: placesOf(element),
    // Not in a dialog of the page that holds the whole table.
    trigger:
      panel && !panel.querySelector(partSelector("root"))
        ? document.querySelector<HTMLElement>(
            '[aria-haspopup][aria-expanded="true"]'
          )
        : null,
  };
}

/**
 * Take the focus back to where it was. An editor or a panel may have closed
 * as it lost the focus: then its cell, or the panel's button, takes it.
 *
 * @param origin - What {@link focusOrigin} remembered.
 */
export function returnFocus({ element, places, trigger }: FocusOrigin): void {
  if (element.isConnected) {
    element.focus();
    return;
  }
  // What closes is still drawn, and still holds the focus.
  queueMicrotask(() => {
    if (isHeld()) return;
    if (trigger?.isConnected) trigger.focus();
    else focusBeside(element, places);
  });
}

/**
 * Keep the keyboard beside a button that disables itself or makes room when it
 * is pressed: "undo" on the last change, "clear all" once nothing is filtered,
 * "add condition" in a filter that had none. Call it before the button's state
 * changes. Focus goes to the control now in its place, else the one before it.
 *
 * @param injector - The caller's injector, whose next drawing is waited for.
 */
export function keepFocusBeside(injector: Injector): void {
  const pressed = focusedElement();
  if (!pressed || pressed === document.body) return;
  const places = placesOf(pressed);
  afterNextRender(
    () => {
      focusBeside(pressed, places);
    },
    { injector }
  );
}

/**
 * Keep the keyboard on a button that is disabled while the work it started
 * runs, such as an export or a request for more rows: back on the button once
 * the work is done, or, when the button is gone by then, on the control in its
 * place, else the one before it.
 *
 * @param busy - Whether the work is running, read as the table draws.
 * @param injector - The table's injector.
 * @returns Call it as the button is pressed.
 */
export function keepingBusyFocus(
  busy: () => boolean,
  injector: Injector
): () => void {
  let resume: (() => void) | undefined;
  afterRenderEffect(
    {
      read: () => {
        if (busy()) return;
        resume?.();
        resume = undefined;
      },
    },
    { injector }
  );
  return () => {
    const pressed = focusedElement();
    if (!pressed || pressed === document.body) return;
    const places = placesOf(pressed);
    resume = () => {
      focusBeside(pressed, places);
    };
  };
}

/**
 * Keep the keyboard on a part whose button moves it one place in its list, so
 * pressing again moves the same part on. Call it as the button is pressed. At
 * an end of the list, where the part moves the other way only, that button
 * takes the focus.
 *
 * @param part - The part name of what moves.
 * @param list - The part name of the list it moves in.
 * @param step - Which way it moves; the button for the other way is drawn on
 *   that side.
 * @param injector - An injector that outlives the part.
 */
export function keepFocusOnMoved(
  part: string,
  list: string,
  step: -1 | 1,
  injector: Injector
): void {
  const pressed = focusedElement();
  const own = partSelector(part);
  const moved = pressed?.closest(own);
  const around = moved?.closest(partSelector(list));
  if (!pressed || !moved || !around) return;
  const buttonsOf = (of: Element | undefined) => [
    ...(of?.querySelectorAll("button") ?? []),
  ];
  const place = [...around.querySelectorAll(own)].indexOf(moved) + step;
  const before = buttonsOf(moved);
  const at = before.findIndex((button) => button === pressed);
  // The button for the other way may come or go with the place, on its side:
  // the pressed one keeps its distance from the far side.
  const fromEnd = before.length - at;
  afterNextRender(
    () => {
      if (isHeld() && focusedElement() !== pressed) return;
      const buttons = buttonsOf(around.querySelectorAll(own)[place]);
      const same = step === -1 ? at : buttons.length - fromEnd;
      [buttons[same], buttons[same - step], ...buttons]
        .find((button) => button?.disabled === false)
        ?.focus();
    },
    { injector }
  );
}

/** The button in a row whose menu, drawn outside the row, has the focus. */
function rowTriggerOf(held: Element, table: Element): Element | null {
  if (
    held.closest("[data-row-id]") ||
    !held.closest('[role$="dialog"],[role="menu"]')
  )
    return null;
  return table.querySelector(
    '[data-row-id] [aria-haspopup][aria-expanded="true"]'
  );
}

/**
 * Keep the keyboard in the table while its rows or columns are drawn anew. A
 * browser takes the focus off an editor or a button whose row it moves, and
 * off one whose row left the data: the first takes it back, and the second
 * hands it to the control now in its place, also from the row's open menu. The
 * place of a focused cell is the grid's own to fill.
 *
 * @param drawn - Reads what is about to be drawn, tracked.
 * @param root - The table's element.
 * @param injector - The table's injector.
 */
export function keepHeldFocus(
  drawn: () => void,
  root: () => HTMLElement | null,
  injector: Injector
): void {
  if (!onBrowser(injector)) return;
  let held:
    | {
        element: HTMLElement;
        places: ReturnType<typeof placesOf>;
        release: () => void;
        /** The open menu of a row that has the focus, drawn elsewhere. */
        menu?: Element;
      }
    | undefined;
  effect(
    () => {
      drawn();
      held?.release();
      const table = root();
      const element = focusedElement();
      held =
        table &&
        element instanceof HTMLElement &&
        element.closest("[data-row-id]") &&
        table.contains(element)
          ? {
              element,
              places: placesOf(element),
              release: holdFocusThroughMove(element, table),
            }
          : undefined;
      const trigger = table && element && rowTriggerOf(element, table);
      if (trigger instanceof HTMLElement)
        held = {
          element: trigger,
          places: placesOf(trigger),
          release: () => undefined,
          menu: element,
        };
    },
    { injector }
  );
  afterRenderEffect(
    () => {
      drawn();
      const was = held;
      held = undefined;
      was?.release();
      if (!was || was.element.isConnected || was.element.matches("td,th"))
        return;
      // A menu may still be drawn as it goes, its button already gone.
      if (was.menu && focusedElement() === was.menu)
        (was.menu as HTMLElement).blur();
      focusBeside(was.element, was.places);
    },
    { injector }
  );
}

/** What a row offers once its editors are gone, best first. */
const ROW_CONTROLS = [
  partSelector("action-button"),
  partSelector("row-actions-trigger"),
  CONTROLS,
];

/**
 * Keep the keyboard in the row whose editors are about to close. Call it
 * before the row is drawn without them: focus then goes to the row's Edit
 * button, else to another control of the row.
 *
 * @param injector - The caller's injector, whose next drawing is waited for.
 */
export function keepRowFocus(injector: Injector): void {
  const row = focusedElement()?.closest("[data-row-id]");
  if (!row) return;
  afterNextRender(
    () => {
      if (isHeld() || !row.isConnected) return;
      focusAfterRemoval({
        root: row,
        control: partSelector("row-edit-begin"),
        index: 0,
        otherwise: ROW_CONTROLS,
      });
    },
    { injector }
  );
}

/**
 * Keep the keyboard on a row that is about to be drawn in another place, such
 * as one that is pinned. Call it before the row moves: if the pressed control
 * is then gone, focus goes to the row's own actions where it now stands.
 *
 * @param rowId - The row that moves.
 * @param injector - The table's injector, whose next drawing is waited for.
 */
export function keepFocusOnMovedRow(rowId: string, injector: Injector): void {
  const table = injector.get<ElementRef<HTMLElement> | null>(ElementRef, null, {
    optional: true,
  })?.nativeElement;
  if (!table || !isHeld()) return;
  afterNextRender(
    () => {
      if (isHeld()) return;
      const row = table.querySelector(`[data-row-id="${CSS.escape(rowId)}"]`);
      focusAfterRemoval({
        root: row,
        control: partSelector("action-button"),
        index: 0,
        otherwise: ROW_CONTROLS,
        preventScroll: true,
      });
    },
    { injector }
  );
}

/** A row of the body, or a card of the list. */
const BODY_ENTRY = `tbody > *,${partSelector("cards")} > *`;

/**
 * Keep the keyboard where a "show more" row stood, once the rows it offered
 * are drawn: on the first control of the row now in its place, else on the
 * nearest one before it. Call it as the row's button is pressed.
 *
 * @param injector - The caller's injector, whose next drawing is waited for.
 */
export function keepFocusOnRevealed(injector: Injector): void {
  const entry = focusedElement()?.closest(BODY_ENTRY);
  const list = entry?.parentElement;
  if (!entry || !list) return;
  const at = [...list.children].indexOf(entry);
  afterNextRender(
    () => {
      if (isHeld()) return;
      const [place, ...before] = [...list.children].slice(0, at + 1).reverse();
      [place, ...before].some(
        (row) =>
          row !== undefined &&
          focusAfterRemoval({
            root: row,
            control: CONTROLS,
            index: 0,
            otherwise: [],
          })
      );
    },
    { injector }
  );
}
