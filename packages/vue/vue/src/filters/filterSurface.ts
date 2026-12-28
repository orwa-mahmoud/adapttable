/** The session of a kit's filter panel, apart from how the kit draws it. */
import { focusedElement, isComposingKey } from "@adapttable/core/binding";
import { onMounted, shallowRef, watch } from "vue";

import { useFeatureState } from "../featureState";
import { scheduleTick } from "../scheduleTick";
import { useScopeActivity } from "../store";
import { FULLSCREEN_MODEL } from "../viewControls/contracts";
import type { FilterPanelSurfaceProps } from "./filterPanelChrome";

/** The panel a kit draws for {@link useFilterSurface}. @public */
export interface FilterSurfacePanel {
  /** The panel's element while it is drawn. */
  readonly panel: () => HTMLElement | null;
  /** The library's own root around the panel, which may hold focus. */
  readonly root?: string;
  /** Keeps Tab inside a modal panel; returns whether it moved focus. */
  readonly trapTab?: (event: KeyboardEvent, panel: HTMLElement) => boolean;
  /** Whether a control inside the panel took the Escape already. */
  readonly handled?: (event: KeyboardEvent) => boolean;
  /** Whether the library itself returns focus and Escape from this panel. */
  readonly managed?: () => boolean;
}

/** What {@link useFilterSurface} hands a kit. @public */
export interface FilterSurface {
  /** Whether there is anything to draw: mounted, and not put away. */
  readonly shown: () => boolean;
  /** Whether the panel is open and its table is on screen. */
  readonly opened: () => boolean;
  /** Asks the table to close the panel. */
  readonly close: FilterPanelSurfaceProps["onClose"];
  /** Closes the panel on an Escape that belongs to it. */
  readonly keydown: (event: KeyboardEvent) => void;
  /** Lets Escape through a closed combobox that would swallow it. */
  readonly captureKeydown: (event: KeyboardEvent) => void;
  /** Moves focus into the panel unless the reader has moved it elsewhere. */
  readonly focusPanel: () => void;
  /** Where the panel mounts, when the table says. */
  readonly container: () => HTMLElement | undefined;
}

/**
 * Hears a key while focus is still on the control that opened a panel, before
 * the panel has taken it.
 *
 * @param open - Whether the panel is open.
 * @param anchor - The control that opened it.
 * @param keydown - The panel's own key listener.
 *
 * @public
 */
export function useAnchorKeydown(
  open: () => boolean,
  anchor: () => HTMLElement | null | undefined,
  keydown: (event: KeyboardEvent) => void
): void {
  watch(
    open,
    (listening, _previous, cleanup) => {
      const document = anchor()?.ownerDocument;
      if (!listening || !document) return;
      document.addEventListener("keydown", keydown);
      cleanup(() => document.removeEventListener("keydown", keydown));
    },
    { immediate: true }
  );
}

/**
 * The part of a filter panel every library popover and drawer needs: how it
 * closes, which keys it answers and where focus goes.
 *
 * @param props - What the binding hands the kit's filter surface.
 * @param own - What the kit's panel says about itself.
 * @returns The panel's session.
 *
 * @public
 */
export function useFilterSurface(
  props: FilterPanelSurfaceProps & { readonly modal: boolean },
  own: FilterSurfacePanel
): FilterSurface {
  const mounted = shallowRef(false);
  const active = useScopeActivity();
  const fullscreen = useFeatureState(FULLSCREEN_MODEL);
  onMounted(() => {
    mounted.value = true;
  });
  const opened = (): boolean => active.value && props.open;
  const managed = (): boolean => own.managed?.() === true;
  const close: FilterSurface["close"] = (reason) => {
    if (opened()) props.onClose(reason);
  };
  // A library popover remembers no opener, so a panel that closes while it
  // holds focus returns it to the anchor.
  watch(
    () => props.open,
    (open, wasOpen) => {
      if (open || !wasOpen || managed()) return;
      const panel = own.panel();
      const root = own.root ? panel?.closest(own.root) : undefined;
      const focused = panel && focusedElement(panel.ownerDocument);
      if (
        focused &&
        focused !== root &&
        focused !== focused.ownerDocument.body &&
        !panel?.contains(focused)
      )
        return;
      const { anchor } = props;
      scheduleTick(() => {
        if (
          !active.value ||
          props.open ||
          props.anchor !== anchor ||
          !anchor?.isConnected
        )
          return;
        const now = focusedElement(anchor.ownerDocument);
        // Focus the reader has moved somewhere of their own stays there.
        if (
          !now?.isConnected ||
          now === now.ownerDocument.body ||
          panel?.contains(now) ||
          root?.contains(now)
        )
          anchor.focus();
      });
    },
    { flush: "sync" }
  );
  const keydown = (event: KeyboardEvent): void => {
    // The palette opens over the panel, and answers its own keys.
    if (
      event.target instanceof Element &&
      event.target.closest('[data-adapttable-part="command-palette"]')
    )
      return;
    const panel = own.panel();
    if (props.modal && panel && own.trapTab?.(event, panel)) return;
    if (event.key !== "Escape") return;
    event.stopPropagation();
    // A nested overlay or an input method owns its own Escape, so the panel
    // keeps those inside itself.
    const handled = own.handled?.(event) ?? event.defaultPrevented;
    if (handled || isComposingKey(event)) return;
    event.preventDefault();
    close("escape");
  };
  useAnchorKeydown(
    () => opened() && !managed(),
    () => props.anchor,
    keydown
  );
  return {
    shown: () => mounted.value && active.value,
    opened,
    close,
    keydown,
    // An open combobox keeps the event so its own list closes first.
    captureKeydown: (event) => {
      const { target } = event;
      if (
        target instanceof Element &&
        target.getAttribute("role") === "combobox" &&
        target.getAttribute("aria-expanded") !== "true"
      )
        keydown(event);
    },
    focusPanel: () => {
      const panel = own.panel();
      if (!opened() || !panel) return;
      const { body } = panel.ownerDocument;
      const activeElement = focusedElement(panel.ownerDocument);
      const root = own.root ? panel.closest(own.root) : null;
      // Focus the reader already took to a field of the panel stays there.
      if ([null, body, root, props.anchor].includes(activeElement))
        panel.focus({ preventScroll: true });
    },
    container: () =>
      props.container ?? fullscreen.value?.container ?? undefined,
  };
}
