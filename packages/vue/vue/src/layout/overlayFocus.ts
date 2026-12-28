/** Focus, scrollbar and dismissal helpers the kits' own overlays share. */
import { focusedElement, isComposingKey } from "@adapttable/core/binding";
import { type VNodeProps, watch } from "vue";

import type { ElementRef } from "../attrs";
import { scheduleTick } from "../scheduleTick";

/**
 * Distance a fixed overlay is placed left of its trigger when the page
 * reserves a scrollbar gutter and the scrollbar itself is not taking that
 * space. Overlay math uses the wider viewport; the layout box does not.
 *
 * @public
 */
export function rtlScrollbarGutter(
  dir: string | undefined,
  view: Window | null | undefined
): string {
  if (dir !== "rtl" || !view) return "0px";
  const layout = view.document.documentElement.getBoundingClientRect().width;
  const gutter = view.innerWidth - layout;
  return `${Math.max(gutter, 0)}px`;
}

/**
 * The size of a panel that opens beside its control, and the shift that keeps
 * it off a classic scrollbar on the left of a right-to-left page.
 *
 * @param dir - The panel's direction.
 * @param anchor - The control the panel opens beside.
 *
 * @public
 */
export function anchoredPanelStyle(
  dir: string | undefined,
  anchor: HTMLElement | null | undefined
): { readonly width: string; readonly translate: string } {
  return {
    width: "min(28rem, calc(100vw - 1rem))",
    translate: `${rtlScrollbarGutter(dir, anchor?.ownerDocument.defaultView)} 0`,
  };
}

/**
 * Whether an attribute bag's `ref` is a callback a kit control can hand its
 * DOM target to.
 *
 * @public
 */
export function isElementRef(value: unknown): value is ElementRef<Element> {
  return typeof value === "function";
}

/**
 * The event handlers behind a fall-through listener attribute, which Vue
 * hands over as one function or as an array of them.
 *
 * @public
 */
export function eventHandlers<TEvent>(
  value: unknown
): ((event: TEvent) => void)[] {
  const list: unknown[] = Array.isArray(value) ? (value as unknown[]) : [value];
  return list.filter(
    (handler): handler is (event: TEvent) => void =>
      typeof handler === "function"
  );
}

function isFocusTarget(value: unknown): value is { focus(): void } {
  return (
    value !== null &&
    typeof value === "object" &&
    "focus" in value &&
    typeof value.focus === "function"
  );
}

/**
 * A component ref that keeps the kit control's exposed focus handle, with its
 * stable identity. A control without a `focus` method is a kit defect, named
 * by `kit` in the error.
 *
 * @public
 */
export function focusControlRef(
  kit: string,
  set: (target: { focus(): void } | null) => void
): VNodeProps["ref"] {
  return (value) => {
    if (value === null) {
      set(null);
      return;
    }
    if (!isFocusTarget(value))
      throw new Error(
        `AdaptTable: ${kit} control must expose its supported focus method.`
      );
    set(value);
  };
}

const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function tabbables(panel: HTMLElement, ignore?: string): HTMLElement[] {
  return [...panel.querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (element) =>
      !element.hidden &&
      !element.closest("[hidden]") &&
      !(ignore && element.matches(ignore))
  );
}

/**
 * The panel's first control a reader can Tab to, if it has one.
 *
 * @param ignore - A selector for stops the kit adds that a reader never tabs to.
 *
 * @public
 */
export function firstTabbable(
  panel: HTMLElement,
  ignore?: string
): HTMLElement | undefined {
  return tabbables(panel, ignore)[0];
}

/**
 * Keeps Tab and Shift+Tab cycling through a modal panel's own controls, so
 * focus never reaches the page the backdrop covers: for a kit whose modal
 * surface does not hold Tab inside itself. Returns whether it moved focus.
 *
 * @param ignore - A selector for stops the kit adds that a reader never tabs to.
 *
 * @public
 */
export function trapTab(
  event: KeyboardEvent,
  panel: HTMLElement,
  ignore?: string
): boolean {
  if (event.key !== "Tab" || event.defaultPrevented || isComposingKey(event))
    return false;
  const tabbable = tabbables(panel, ignore);
  const focused = focusedElement(panel.ownerDocument);
  const first = tabbable[0];
  const last = tabbable.at(-1);
  if (!first || !last) {
    event.preventDefault();
    panel.focus({ preventScroll: true });
    return true;
  }
  if (event.shiftKey && (focused === first || focused === panel)) {
    event.preventDefault();
    last.focus({ preventScroll: true });
    return true;
  }
  if (!event.shiftKey && focused === last) {
    event.preventDefault();
    first.focus({ preventScroll: true });
    return true;
  }
  return false;
}

/**
 * Calls `onOutside` for a pointer press that lands outside every element
 * `inside` names while `enabled` is true: for a panel that owns its own
 * dismissal because the kit's popover closes only on its own trigger.
 *
 * @public
 */
export function useOutsideDismiss(
  enabled: () => boolean,
  document: () => Document | undefined,
  inside: () => readonly (Element | null | undefined)[],
  onOutside: (event: MouseEvent) => void
): void {
  watch(
    [enabled, document],
    ([on, target], _previous, cleanup) => {
      if (!on || !target) return;
      const listener = (event: MouseEvent) => {
        const node = event.target;
        if (
          node instanceof Node &&
          inside().some((element) => element?.contains(node))
        )
          return;
        onOutside(event);
      };
      target.addEventListener("mousedown", listener, true);
      cleanup(() => target.removeEventListener("mousedown", listener, true));
    },
    { immediate: true, flush: "post" }
  );
}

/**
 * Whether a press landed in a list or a calendar that a field inside `panel`
 * opened. Such a popup mounts away from the panel, and a press in it is not a
 * press outside. A field names its popup with `aria-controls`.
 *
 * @param panel - The panel the field is in.
 * @param target - What was pressed.
 * @param popup - A selector for the popup's own root, when the element a field
 *   names is only a part of it.
 *
 * @public
 */
export function inOwnPopup(
  panel: Element | null | undefined,
  target: EventTarget | null,
  popup?: string
): boolean {
  if (!panel || !(target instanceof Node)) return false;
  return [...panel.querySelectorAll("[aria-controls]")].some((field) => {
    const id = field.getAttribute("aria-controls") ?? "";
    const named = id ? field.ownerDocument.getElementById(id) : null;
    const root = popup ? (named?.closest(popup) ?? named) : named;
    return root?.contains(target) === true;
  });
}

/**
 * Complete a native overlay's unmount without stealing a newer focus owner:
 * focus returns to `opener` when it was inside `root` and nothing else took
 * it since.
 *
 * @public
 */
export function finishOverlayFocus(
  opener: HTMLElement | null,
  root: HTMLElement | null,
  current: () => boolean
): void {
  if (!opener || !root) return;
  const doc = opener.ownerDocument;
  const origin = focusedElement(doc);
  if (!origin || !root.contains(origin)) return;
  const ownerModal = opener.closest('[aria-modal="true"]');
  scheduleTick(() => {
    if (
      !current() ||
      !opener.isConnected ||
      opener.matches(":disabled,[aria-disabled='true']") ||
      opener.closest("[hidden],[inert]")
    )
      return;
    if (focusedElement(doc) !== doc.body && focusedElement(doc) !== origin)
      return;
    if (
      [...doc.querySelectorAll('[aria-modal="true"]')].some(
        (modal) => modal !== ownerModal && !modal.contains(opener)
      )
    )
      return;
    const view = doc.defaultView;
    for (
      let element: HTMLElement | null = opener;
      element;
      element = element.parentElement
    ) {
      const style = view?.getComputedStyle(element);
      if (style?.display === "none" || style?.visibility === "hidden") return;
    }
    opener.focus({ preventScroll: true });
  });
}
