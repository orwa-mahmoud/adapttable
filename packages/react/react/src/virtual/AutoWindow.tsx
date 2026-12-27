/**
 * The row window beside a body that is already on the page.
 *
 * It draws nothing. The body stays mounted while the window arrives, so the
 * focus, the selection and the scroll position stay with it. Reached only
 * through {@link ./windowLoader}, which loads it as a file that holds copies
 * of the modules it uses. A context of the table is therefore not visible
 * here: what the window reads comes in as props.
 */

import { drawnItemSize } from "@adapttable/core/binding";
import {
  memo,
  type ReactNode,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";

import type { TableChrome } from "../chrome/tableChromeContract";
import { FeatureStates } from "../features/featureState";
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
  /** What the table's features published. */
  readonly featureStates: ReadonlyMap<string, unknown>;
}

function AutoWindowRows<TRow>({
  chrome,
  props,
  scrollBox,
  bodies,
}: Omit<AutoWindowProps<TRow>, "featureStates">): ReactNode {
  const { isMobile, rootRef } = chrome;
  // The rows on the page say how tall a row is, so the space held for the rest
  // is right from the start and what the reader looks at stays in place. The
  // React Compiler leaves this component as it is for that one read: the rows
  // were committed before it mounts, and the size is kept.
  const [drawn] = useState(() => ({
    isMobile,
    size: drawnItemSize(rootRef.current, isMobile ? "card" : "row"),
  }));
  const windowedProps = useMemo(
    () => ({
      ...props,
      virtualize: true,
      estimateCardSize:
        props.estimateCardSize ?? (drawn.isMobile ? drawn.size : undefined),
      estimateRowSize:
        props.estimateRowSize ?? (drawn.isMobile ? undefined : drawn.size),
    }),
    [drawn, props]
  );
  const windowed = useVirtualChromeBody(chrome, windowedProps, scrollBox);
  // Before its first measurement the window holds no rows. The body keeps the
  // rows it has until there are some to take their place.
  const ready =
    windowed.body.virtualization.rows.length > 0 ||
    chrome.source.rows.length === 0;
  if (ready) bodies.write(chrome, windowed);
  // A body drawn in this same pass already has these rows, and stays as it is.
  useLayoutEffect(() => {
    bodies.notify();
  });
  return null;
}

function AutoWindowScope<TRow>({
  featureStates,
  ...rows
}: AutoWindowProps<TRow>): ReactNode {
  return (
    <FeatureStates states={featureStates}>
      <AutoWindowRows {...rows} />
    </FeatureStates>
  );
}

/**
 * Runs the window's hooks and leaves the rows for the body beside it. Kept
 * while its props are, so the body's own passes do not run it again.
 */
export const AutoWindow = memo(AutoWindowScope) as typeof AutoWindowScope;
