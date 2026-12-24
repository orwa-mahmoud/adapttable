/** The page's printing, for a body that draws a window of its rows. */
import { observeTablePrint } from "@adapttable/core/binding";
import { type RefObject, useEffect, useState } from "react";
import { flushSync } from "react-dom";

import { useEventCallback } from "../hooks/useEventCallback";

/**
 * Whether the page is being printed. The body is told before the browser
 * reads the page, also when a script calls `window.print()`, so it can draw
 * every row; its scroll box is opened for the print and scrolled back after.
 *
 * @param armed - Whether the body draws a window at all.
 * @param root - An element of the page the table is in.
 * @param scrollBox - The box the rows scroll in, when they have one.
 */
export function useNativePrint(
  armed: boolean,
  root: RefObject<Element | null> | undefined,
  scrollBox: () => HTMLElement | null
): boolean {
  const [printing, setPrinting] = useState(false);
  // One observer for as long as the body is armed: a print under way would
  // never end for a second one.
  const readBox = useEventCallback(scrollBox);
  useEffect(() => {
    const owner = root?.current?.ownerDocument.defaultView;
    if (!owner || !armed) return;
    return observeTablePrint(owner, readBox, (next) => {
      flushSync(() => setPrinting(next));
    });
  }, [armed, readBox, root]);
  return printing;
}
