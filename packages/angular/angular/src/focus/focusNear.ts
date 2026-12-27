import { focusAfterRemoval } from "@adapttable/core/binding";
import {
  afterNextRender,
  afterRenderEffect,
  ElementRef,
  type Injector,
} from "@angular/core";

const CONTROLS =
  'button:not(:disabled),input:not(:disabled),select:not(:disabled),[tabindex]:not([tabindex="-1"])';

/** Where focus may land when the group itself is gone. */
const AROUND =
  '[data-adapttable-part="filters-form"],[role="dialog"],[data-adapttable-part="root"]';

const partSelector = (name: string): string =>
  `[data-adapttable-part="${name}"]`;

/**
 * Whether something on the page holds focus. A button that is disabled does
 * not: the browser is about to take the focus off it.
 */
function isHeld(): boolean {
  const held = document.activeElement;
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
  const pressed = document.activeElement;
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

/** Focus the control nearest to a button that is now disabled. */
function focusBeside(pressed: Element): void {
  let around = pressed.parentElement;
  while (around && !around.querySelector(CONTROLS)) {
    around = around.parentElement;
  }
  if (!around) return;
  const after = [...around.querySelectorAll(CONTROLS)].findIndex(
    (control) =>
      pressed.compareDocumentPosition(control) &
      Node.DOCUMENT_POSITION_FOLLOWING
  );
  focusPlace(around, after < 0 ? Number.MAX_SAFE_INTEGER : after);
}

/**
 * Keep the keyboard beside a button that disables itself when it is pressed:
 * "undo" on the last change, "clear all" once nothing is filtered. Call it
 * before the button's state changes. Focus goes to the control after it, else
 * the one before it.
 *
 * @param injector - The caller's injector, whose next drawing is waited for.
 */
export function keepFocusBeside(injector: Injector): void {
  const pressed = document.activeElement;
  if (!pressed || pressed === document.body) return;
  afterNextRender(
    () => {
      if (pressed.matches(":disabled") && !isHeld()) focusBeside(pressed);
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
  const row = document.activeElement?.closest("[data-row-id]");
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
  const entry = document.activeElement?.closest(BODY_ENTRY);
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

/**
 * Keep the keyboard on "load more" while it is disabled for the rows it asked
 * for: back on the button once they are drawn, or, when they were the last, on
 * the nearest control above it.
 *
 * @param state - Whether rows are on their way, and how many are drawn.
 * @param injector - The table's injector.
 * @returns Call it as the button is pressed.
 */
export function keepingLoadMoreFocus(
  state: () => { readonly loading: boolean; readonly count: number },
  injector: Injector
): () => void {
  let pressed: Element | null = null;
  let area: Element | null = null;
  afterRenderEffect(
    {
      read: () => {
        const { loading } = state();
        const button = pressed;
        if (loading || !button) return;
        pressed = null;
        if (isHeld()) return;
        if (button.isConnected) {
          focusAfterRemoval({
            root: button.parentElement,
            control: CONTROLS,
            index: 0,
            otherwise: [],
          });
          return;
        }
        if (area?.isConnected) focusPlace(area, Number.MAX_SAFE_INTEGER);
      },
    },
    { injector }
  );
  return () => {
    const held = document.activeElement;
    if (!held?.closest(partSelector("load-more"))) return;
    pressed = held;
    area = held.closest(partSelector("root"));
  };
}
