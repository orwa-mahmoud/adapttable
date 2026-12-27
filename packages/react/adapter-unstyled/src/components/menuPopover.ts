import { OVERLAY_LAYER, useLatest } from "@adapttable/react/adapter";
import {
  type CSSProperties,
  type RefCallback,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
} from "react";

import { placeOverlayBelowTrigger } from "./overlayPlacement";

/**
 * Inline style for a toolbar menu panel portalled to `document.body`.
 * Positioning only — `border` / `padding` stay on `classNames` so a Tailwind
 * or shadcn map can draw the card. `minInlineSize` kills the fieldset
 * min-content default.
 */
export const MENU_PANEL_STYLE: CSSProperties = {
  position: "fixed",
  zIndex: OVERLAY_LAYER.panel,
  margin: 0,
  minInlineSize: 0,
  overflowY: "auto",
  outline: "none",
};

/** The elements an anchored panel tracks. */
export interface AnchoredPanelRefs {
  /** Attach to the wrapper — pointer-downs inside it do not close the panel. */
  rootRef: RefObject<HTMLDivElement | null>;
  /** Attach to the trigger — the panel sits under it. */
  triggerRef: RefObject<HTMLButtonElement | null>;
  /** Attach to the portalled panel — clicks inside it must not count as outside. */
  panelRef: RefCallback<HTMLElement>;
}

/**
 * A panel portalled under its trigger: it follows the trigger through
 * scrolling and resizing, takes the focus when it opens, and a pointer-down
 * outside the wrapper and the panel asks it to close. The panel element takes
 * `tabIndex={-1}`.
 */
export function useAnchoredPanel(
  open: boolean,
  onClose: () => void
): AnchoredPanelRefs {
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelNode = useRef<HTMLElement>(null);
  const panelRef = useCallback<RefCallback<HTMLElement>>((el) => {
    panelNode.current = el;
  }, []);
  const close = useLatest(onClose);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (panelNode.current?.contains(target)) return;
      close.current();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open, close]);

  useEffect(() => {
    // The panel sits at the end of the page: without the focus, the next Tab
    // would go on from its button and miss it.
    if (open) panelNode.current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const panel = panelNode.current;
    const trigger = triggerRef.current;
    if (!panel || !trigger) return;
    const dir = getComputedStyle(trigger).direction === "rtl" ? "rtl" : "ltr";
    const place = () => placeOverlayBelowTrigger(panel, trigger, dir);
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  return { rootRef, triggerRef, panelRef };
}
