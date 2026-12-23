/**
 * The row window beside a body that is already on the page.
 *
 * It draws nothing. The body stays mounted while the window arrives, so the
 * focus, the selection and the scroll position stay with it. Reached only
 * through {@link ./windowLoader}.
 */

import { memo, type ReactNode, useLayoutEffect, useMemo, useRef } from "react";

import type { TableChrome } from "../chrome/tableChromeContract";
import type { ComposedTableProps } from "../props";
import { useVirtualChromeBody } from "./useVirtualChromeBodyData";
import type { WindowedBodies } from "./windowedBodies";

/** What the window beside a body reads. */
export interface AutoWindowProps<TRow> {
  readonly chrome: TableChrome<TRow>;
  readonly props: ComposedTableProps<TRow>;
  /** The box the rows already scroll in, when the table has one. */
  readonly scrollBox: HTMLElement | null;
  readonly bodies: WindowedBodies<TRow>;
}

function AutoWindowRows<TRow>({
  chrome,
  props,
  scrollBox,
  bodies,
}: AutoWindowProps<TRow>): ReactNode {
  const windowedProps = useMemo(
    () => ({ ...props, virtualize: true }),
    [props]
  );
  const windowed = useVirtualChromeBody(chrome, windowedProps, scrollBox);
  // Before its first measurement the window holds no rows. The body keeps the
  // rows it has until there are some to take their place.
  const ready =
    windowed.body.virtualization.rows.length > 0 ||
    chrome.source.rows.length === 0;
  if (ready) bodies.write(chrome, windowed);
  const shown = useRef<object | undefined>(undefined);
  useLayoutEffect(() => {
    // A new chrome means the table drew the body in this same pass.
    if (ready && shown.current === chrome) bodies.move();
    shown.current = chrome;
  });
  return null;
}

/**
 * Runs the window's hooks and leaves the rows for the body beside it. Kept
 * while its props are, so the body's own passes do not run it again.
 */
export const AutoWindow = memo(AutoWindowRows) as typeof AutoWindowRows;
