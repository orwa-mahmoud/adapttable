import { type RefObject, useCallback, useState } from "react";

import { openingSide } from "./panelHeight";

/** Whether a kit's panel is open, and the side of its trigger it stands on. */
export interface PanelOpen {
  readonly open: boolean;
  /** Chosen as the panel opens, for `KitPopoverProps.side`. */
  readonly side: "top" | "bottom";
  readonly setOpen: (open: boolean) => void;
}

/**
 * Open and close a kit's panel, on the side with room for it.
 *
 * @param anchor - The panel's trigger.
 * @returns The panel's state.
 *
 * @internal
 */
export function usePanelOpen(anchor: RefObject<Element | null>): PanelOpen {
  const [open, setOpenState] = useState(false);
  const [side, setSide] = useState<PanelOpen["side"]>("bottom");
  const setOpen = useCallback(
    (next: boolean) => {
      if (next) setSide(openingSide(anchor.current));
      setOpenState(next);
    },
    [anchor]
  );
  return { open, side, setOpen };
}
