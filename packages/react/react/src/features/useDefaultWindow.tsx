/**
 * Load the row window on demand when the measured count says to.
 *
 * The virtualize module stays out of a plain table's first load. A host
 * that already composed `virtualize` keeps that feature. The direct rows
 * stay up while the module is pending and after it fails. A failed module
 * URL is not retried in the same document.
 */
import { devWarn } from "@adapttable/core";
import {
  explicitWindowChoice,
  flattenFeatures,
  resolvePaginationMode,
  windowByDefault,
  type WindowLayout,
} from "@adapttable/core/binding";
import { useEffect, useState } from "react";

import { useIsMobile } from "../hooks/useIsMobile";
import type { DataTableShellProps } from "../shell/shellContract";
import type { StaticTableFeature } from "./tableFeature";

let windowFeature: Promise<StaticTableFeature | undefined> | undefined;

function loadWindowFeature(): Promise<StaticTableFeature | undefined> {
  windowFeature ??= import("./virtualize")
    .then((mod) => mod.virtualize())
    .catch((error: unknown) => {
      const detail =
        error instanceof Error ? (error.stack ?? error.message) : String(error);
      devWarn(
        `The row window did not load. Reload the page to try again.\n${detail}`
      );
      return undefined;
    });
  return windowFeature;
}

/**
 * The shell props, plus the window feature when this table should window
 * and the host did not compose one.
 *
 * @param incoming - The shell props.
 * @param paintedRows - Entries the direct body would paint. Grouped entries
 *   when grouped, otherwise tree entries, otherwise the live source rows.
 */
export function useDefaultWindow<TRow>(
  incoming: DataTableShellProps<TRow>,
  paintedRows: number
): DataTableShellProps<TRow> {
  const mobile = useIsMobile(incoming.mobileBreakpoint);
  const layout: WindowLayout =
    (incoming.forceMobile ?? mobile) ? "mobile" : "desktop";
  const flat = incoming.features
    ? flattenFeatures(incoming.features)
    : undefined;
  const explicit = explicitWindowChoice(incoming.virtualize, flat);
  const mode = resolvePaginationMode(
    incoming.paginationMode ?? "auto",
    layout === "mobile"
  );
  const wanted = windowByDefault({
    binding: "react",
    layout,
    rowCount: paintedRows,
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
      if (live && feature) setLoaded(feature);
    });
    return () => {
      live = false;
    };
  }, [needsLoad]);
  if (!needsLoad || !loaded) return incoming;
  return {
    ...incoming,
    features: [...(incoming.features ?? []), loaded],
  };
}
