import type { Direction } from "@adapttable/core";
import { focusedElement, isComposingKey } from "@adapttable/core/binding";
import { onScopeDispose, type ShallowRef, shallowRef, watch } from "vue";

import { isElementRef } from "./layout/overlayFocus";
import type { ManagedOverlayPanelProps } from "./overlayPanel";
import { scheduleTick } from "./scheduleTick";
import { useScopeActivity } from "./store";
import { useElementRef } from "./useElementRef";

/** What a kit's popover says about itself to {@link useManagedPanel}. @public */
export interface ManagedPanelOptions {
  /** The control focus goes to when the panel opens. */
  readonly focusSelector: () => string;
  /** The kit's popover root, which may hold focus while the panel opens. */
  readonly popupRoot?: string;
  /** Whether a control inside the panel handled the Escape already. */
  readonly handled?: (event: KeyboardEvent) => boolean;
  /** Runs when the panel's element arrives. */
  readonly onPanel?: (panel: HTMLElement) => void;
}

/** One managed panel's element, direction, dismissal and focus. @public */
export interface ManagedPanel {
  /** The panel's element while it is drawn. */
  readonly panel: Readonly<ShallowRef<HTMLElement | null>>;
  /** The ref of the panel's element. */
  readonly setPanel: (target: unknown) => void;
  /** Whether the panel is open and its owner is current. */
  readonly shown: () => boolean;
  /** The panel's direction: its own, or the one its anchor stands in. */
  readonly dir: () => Direction | undefined;
  /** Reads the direction the anchor stands in. */
  readonly readDirection: () => void;
  /** Closes the panel; Escape hands focus back to the anchor. */
  readonly close: (reason: "escape" | "outside") => void;
  /** Closes the panel on Escape, and keeps an Escape handled inside it there. */
  readonly keydown: (event: KeyboardEvent) => void;
  /** Moves focus into the panel unless the reader has moved it elsewhere. */
  readonly focus: () => void;
}

/**
 * The part of a managed overlay panel every library popover needs: which
 * element it is, which way it reads, how it closes and where focus goes. The
 * kit draws the popover and its content.
 *
 * @param control - The panel's contract with its chrome.
 * @param options - What the kit's popover says about itself.
 * @returns The panel's element, direction, dismissal and focus.
 *
 * @public
 */
export function useManagedPanel(
  control: () => ManagedOverlayPanelProps,
  options: ManagedPanelOptions
): ManagedPanel {
  const active = useScopeActivity();
  const inherited = shallowRef<Direction>();
  const panel = shallowRef<HTMLElement | null>(null);
  const shown = (): boolean =>
    active.value && control().open && control().isCurrent();
  const readDirection = (): void => {
    const { anchor, attrs } = control();
    const view = anchor?.ownerDocument.defaultView;
    if (attrs.dir !== undefined || !anchor || !view) return;
    inherited.value =
      view.getComputedStyle(anchor).direction === "rtl" ? "rtl" : "ltr";
  };
  const setPanel = (target: unknown): void => {
    panel.value = target && target instanceof HTMLElement ? target : null;
    if (panel.value) options.onPanel?.(panel.value);
  };
  useElementRef(
    () => panel.value,
    () => {
      const { ref } = control().attrs;
      return isElementRef(ref) ? ref : undefined;
    }
  );
  let live = true;
  onScopeDispose(() => {
    live = false;
  });
  const close = (reason: "escape" | "outside"): void => {
    if (!shown()) return;
    const closing = control();
    closing.onClose(reason);
    if (reason !== "escape") return;
    scheduleTick(() => {
      if (
        (!live || !control().open) &&
        closing.isCurrent() &&
        closing.anchor?.isConnected
      )
        closing.anchor.focus();
    });
  };
  const keydown = (event: KeyboardEvent): void => {
    if (!shown() || event.key !== "Escape") return;
    event.stopPropagation();
    // An Escape an inner control handled, or one an input method owns, stays
    // inside the panel: a library's focus trap would let go on it.
    const handled = options.handled?.(event) ?? event.defaultPrevented;
    if (handled || isComposingKey(event)) return;
    event.preventDefault();
    close("escape");
  };
  // The anchor stays outside the popover's event tree, and it is the keyboard's
  // owner until focus has moved into the panel.
  watch(
    [active, () => control().anchor, () => control().open],
    ([enabled, anchor, open], _previous, cleanup) => {
      if (!enabled || !anchor || !open) return;
      const document = anchor.ownerDocument;
      document.addEventListener("keydown", keydown);
      cleanup(() => document.removeEventListener("keydown", keydown));
    },
    { immediate: true }
  );
  const focus = (): void => {
    const element = panel.value;
    if (!shown() || !element) return;
    const focused = focusedElement(element.ownerDocument);
    const root = options.popupRoot ? element.closest(options.popupRoot) : null;
    if (
      focused !== control().anchor &&
      focused !== element.ownerDocument.body &&
      focused !== element &&
      (root === null || focused !== root)
    )
      return;
    const first = element.querySelector<HTMLElement>(options.focusSelector());
    (first ?? element).focus({ preventScroll: true });
  };
  const dir = (): Direction | undefined => {
    const own = control().attrs.dir;
    return own === "rtl" || own === "ltr" ? own : inherited.value;
  };
  return {
    panel,
    setPanel,
    shown,
    dir,
    readDirection,
    close,
    keydown,
    focus,
  };
}
