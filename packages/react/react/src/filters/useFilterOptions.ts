import { type FilterDef, type FilterOption } from "@adapttable/core";
import { devWarn } from "@adapttable/core/binding";
import { useContext, useEffect, useState } from "react";

import { useEventCallback } from "../hooks/useEventCallback";
import { useKept } from "../hooks/useKept";
import { OptionsFailure } from "./optionsFailure";

/**
 * Resolved choices for a select/multiSelect control.
 *
 * @public
 */
export interface ResolvedFilterOptions {
  /** The choices to render (empty while an async loader is in flight). */
  options: readonly FilterOption[];
  /** True while an async loader is fetching. */
  loading: boolean;
  /** Why an async loader brought no choices; absent when none failed. */
  error?: unknown;
}

const EMPTY: readonly FilterOption[] = [];

/**
 * Resolve a definition's option source for the auto-built form: arrays are
 * used as-is, async loaders run once on mount (kit forms show their native
 * loading affordance meanwhile), and a leftover `"auto"` — possible only on
 * the server/source tiers, where there is no full dataset to derive from —
 * resolves to no options with a development warning.
 *
 * @public
 */
export function useFilterOptions<TRow>(
  def: Pick<FilterDef<TRow>, "key" | "options"> &
    Partial<Pick<FilterDef<TRow>, "type">>
): ResolvedFilterOptions {
  const source = def.options;
  const isLoader = typeof source === "function";
  const [loaded, setLoaded] = useState<readonly FilterOption[] | null>(null);
  const [loading, setLoading] = useState(isLoader);
  const [error, setError] = useState<unknown>();

  // The load reads the LATEST loader (callers routinely pass it inline, a
  // fresh identity every render) without restarting — only a key change
  // re-runs the effect.
  const startLoad = useEventCallback(() => {
    const loader = source;
    if (typeof loader !== "function") return undefined;
    let alive = true;
    setLoading(true);
    setError(undefined);
    void loader().then(
      (options) => {
        if (!alive) return;
        setLoaded(options);
        setLoading(false);
      },
      (reason: unknown) => {
        if (!alive) return;
        devWarn(
          `async options for filter "${def.key}" failed to load.`,
          reason
        );
        // Never absent: a loader that rejects with nothing failed too.
        const failure =
          reason ?? new Error("The filter's options did not load.");
        setError(() => failure);
        setLoaded(EMPTY);
        setLoading(false);
      }
    );
    return () => {
      alive = false;
    };
  });

  useEffect(() => startLoad(), [isLoader, def.key, startLoad]);

  const failed = isLoader && error !== undefined;
  const tellField = useContext(OptionsFailure);
  useEffect(() => {
    if (!failed || !tellField) return undefined;
    tellField(true);
    return () => {
      tellField(false);
    };
  }, [failed, tellField]);

  // Warn from an effect, not the render path (render stays pure; devWarn
  // already dedupes, this just keeps StrictMode double-renders silent too).
  // A checklist lists what the server counted instead.
  const isLeftoverAuto = source === "auto" && def.type !== "checklist";
  useEffect(() => {
    if (!isLeftoverAuto) return;
    devWarn(
      `filter "${def.key}" uses options: "auto" on a tier with no full dataset — provide an options array or loader.`
    );
  }, [isLeftoverAuto, def.key]);

  const listed: readonly FilterOption[] | undefined = Array.isArray(source)
    ? source
    : undefined;
  return useKept({
    options: listed ?? (isLoader && loaded ? loaded : EMPTY),
    loading: isLoader && loading,
    error: failed ? error : undefined,
  });
}
