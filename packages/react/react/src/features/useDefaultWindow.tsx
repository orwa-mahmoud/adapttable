/**
 * Load the row window on demand when the measured count says to.
 *
 * The virtualize module stays out of a plain table's first load. A host
 * that already composed `virtualize` keeps that feature. While the module
 * loads, the body stays empty so the first paint does not mount every row.
 */
import {
  explicitWindowChoice,
  flattenFeatures,
  resolvePaginationMode,
  windowByDefault,
  type WindowLayout,
} from "@adapttable/core/binding";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { useIsMobile } from "../hooks/useIsMobile";
import { unmeasuredElementRef } from "../layout/useOffsetHeight";
import type { DataTableShellProps } from "../shell/shellContract";
import type { ChromeBodyData } from "../virtual/chromeBodyShared";
import { slotRender } from "./providers";
import {
  CHROME_BODY,
  type ChromeBodyDraw,
  type ChromeBodySlotProps,
} from "./slotKeys";
import type { StaticTableFeature } from "./tableFeature";

function HeldWindowBody<TRow>({
  children,
}: Readonly<ChromeBodySlotProps<TRow>>): ReactNode {
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const body: ChromeBodyData<TRow> = {
    preparedRows: [],
    virtualization: {
      enabled: false,
      rows: [],
      paddingTop: 0,
      paddingBottom: 0,
    },
    loadMoreRef,
    canLoadMore: false,
    virtualScrollRef: unmeasuredElementRef,
    pinnedTopRows: [],
    pinnedBottomRows: [],
    pinnedSummaryTop: [],
    pinnedSummaryBottom: [],
  };
  return children(body);
}

const HELD_WINDOW: StaticTableFeature = {
  id: "virtualize",
  apply: () => ({ virtualize: true }),
  renders: [
    slotRender<ChromeBodyDraw>(CHROME_BODY, (slotProps) => (
      <HeldWindowBody {...slotProps} />
    )),
  ],
};

let windowFeature: Promise<StaticTableFeature> | undefined;

function loadWindowFeature(): Promise<StaticTableFeature> {
  windowFeature ??= import("./virtualize").then((mod) => mod.virtualize());
  return windowFeature;
}

/**
 * The shell props, plus the window feature when this table should window
 * and the host did not compose one.
 */
export function useDefaultWindow<TRow>(
  incoming: DataTableShellProps<TRow>
): DataTableShellProps<TRow> {
  const mobile = useIsMobile(incoming.mobileBreakpoint);
  const layout: WindowLayout =
    incoming.forceMobile === true || mobile ? "mobile" : "desktop";
  const flat = incoming.features
    ? flattenFeatures(incoming.features)
    : undefined;
  const explicit = explicitWindowChoice(incoming.virtualize, flat);
  const mode = resolvePaginationMode(
    incoming.paginationMode ?? "auto",
    layout === "mobile"
  );
  const rowCount = incoming.data?.length ?? incoming.source?.rows.length ?? 0;
  const wanted = windowByDefault({
    binding: "react",
    layout,
    rowCount,
    explicit,
    paged: mode === "paged",
  });
  const already = flat?.some((feature) => feature.id === "virtualize") === true;
  const needsLoad = wanted && !already;
  const [loaded, setLoaded] = useState<StaticTableFeature | undefined>();
  useEffect(() => {
    if (!needsLoad) return undefined;
    let live = true;
    void loadWindowFeature().then((feature) => {
      if (live) setLoaded(feature);
    });
    return () => {
      live = false;
    };
  }, [needsLoad]);
  if (!needsLoad) return incoming;
  return {
    ...incoming,
    features: [...(incoming.features ?? []), loaded ?? HELD_WINDOW],
  };
}
