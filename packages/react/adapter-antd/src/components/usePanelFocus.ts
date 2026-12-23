import { type RefObject, useCallback, useRef } from "react";

/** What a panel in antd's popover needs to take the focus. */
export interface PanelFocus {
  /** Goes on the panel, which takes `tabIndex={-1}`. */
  readonly panelRef: RefObject<HTMLDialogElement | null>;
  /** Goes on antd's popover. */
  readonly afterOpenChange: (open: boolean) => void;
}

/**
 * Hand the focus to a panel once antd's popover shows it.
 *
 * antd draws the popover at the end of the page and leaves the focus on its
 * button, so the next Tab would go on from there and miss the panel.
 */
export function usePanelFocus(): PanelFocus {
  const panelRef = useRef<HTMLDialogElement>(null);
  const afterOpenChange = useCallback((open: boolean) => {
    const panel = panelRef.current;
    if (!open || !panel || panel.contains(document.activeElement)) return;
    panel.focus({ preventScroll: true });
  }, []);
  return { panelRef, afterOpenChange };
}
