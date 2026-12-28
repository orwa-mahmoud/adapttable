/**
 * Where focus goes when the control that was pressed leaves the page.
 *
 * A removed element hands focus to the document, and the next Tab may start
 * from the top. A control that removes itself sends focus to the one that
 * took its place, else to somewhere close that is still there.
 */
import { focusedElement } from "../utils/focusedElement";

const CONTROLS =
  'input:not([type="hidden"]),button,select,textarea,[tabindex]:not([tabindex="-1"])';

/** Whether a control cannot take focus where it stands. */
function isHidden(target: HTMLElement): boolean {
  if (
    target.closest(
      '[hidden],[inert],[aria-hidden="true"],[aria-disabled="true"]'
    )
  )
    return true;
  const view = target.ownerDocument.defaultView;
  for (
    let ancestor: HTMLElement | null = target;
    ancestor;
    ancestor = ancestor.parentElement
  ) {
    const style = view?.getComputedStyle(ancestor);
    if (
      style?.display === "none" ||
      style?.visibility === "hidden" ||
      style?.visibility === "collapse"
    )
      return true;
  }
  return false;
}

/** Focus a part, or the first control inside it that takes focus. */
function focusControl(part: Element, preventScroll = false): boolean {
  if (
    typeof HTMLElement === "undefined" ||
    !(part instanceof HTMLElement) ||
    part.matches(':disabled,[aria-disabled="true"]')
  )
    return false;
  const candidates = part.matches(CONTROLS)
    ? [part]
    : part.querySelectorAll(CONTROLS);
  for (const target of candidates) {
    if (
      !(target instanceof HTMLElement) ||
      target.matches(":disabled") ||
      isHidden(target)
    )
      continue;
    target.focus({ preventScroll });
    if (focusedElement(target.ownerDocument) === target) return true;
  }
  return false;
}

/** Focus the first usable control of the selectors, tried in order. */
export function focusFirst(
  root: ParentNode | null,
  selectors: readonly string[],
  preventScroll = false
): boolean {
  for (const selector of selectors) {
    for (const part of root?.querySelectorAll(selector) ?? []) {
      if (focusControl(part, preventScroll)) return true;
    }
  }
  return false;
}

/**
 * What {@link focusAfterRemoval} needs.
 *
 * @public
 */
export interface FocusAfterRemovalInput {
  /** Where to look, or `null` when it is not on the page. */
  readonly root: ParentNode | null;
  /** The selector every control of the pressed one's kind matches. */
  readonly control: string;
  /** Where the pressed one stood among them, from 0. */
  readonly index: number;
  /** Selectors to try, in order, when none of its kind can take focus. */
  readonly otherwise: readonly string[];
  /** Leave the page where it stands, when the focus follows its own row. */
  readonly preventScroll?: boolean;
}

/**
 * Move focus after a control took itself off the page: to the one now in its
 * place, else the one before it, else the first usable of `otherwise`. Call it
 * once the page is drawn without the control.
 *
 * @param input - See {@link FocusAfterRemovalInput}.
 * @returns Whether something took the focus.
 *
 * @public
 */
export function focusAfterRemoval(input: FocusAfterRemovalInput): boolean {
  const { root, control, index, otherwise, preventScroll } = input;
  const left = [...(root?.querySelectorAll(control) ?? [])];
  for (const next of [left[index], left[index - 1]]) {
    if (next && focusControl(next, preventScroll)) return true;
  }
  return focusFirst(root, otherwise, preventScroll);
}
