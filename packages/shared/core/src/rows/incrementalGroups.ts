/**
 * Grouping's read of an incremental snapshot.
 *
 * The snapshot lives in `incremental.ts`. Grouping asks this module for the
 * groups, so the grouping strategy does not import the cache itself.
 */
import { reconfigureView } from "./evaluator";
import {
  hasIncrementalSnapshot,
  type IncrementalView,
  type IncrementalViewConfig,
  incrementalViewConfig,
  incrementalViewOf,
  sameIncrementalResults,
} from "./incremental";
import { definedConfigPatch } from "./rowQuery";

/**
 * Grouping's snapshot for a row array, kept apart from the engine's.
 * `source` is the engine snapshot it was built from. `view` is the grouped
 * snapshot. Either one may be the view currently attached to the rows.
 */
const groupedSnapshots = /* @__PURE__ */ new WeakMap<
  object,
  { source: IncrementalView<unknown>; view: IncrementalView<unknown> }
>();

/**
 * `view` under `patch`. Grouping states every option it has: one it states as
 * `undefined` is the snapshot's own again, and is cleared when the snapshot
 * was built without it.
 *
 * `source` is the snapshot the rows came with. It is never written: the first
 * regroup takes a record of its own, so what `source` was built with stays
 * readable.
 */
function regrouped<TRow>(
  view: IncrementalView<TRow>,
  patch: Partial<IncrementalViewConfig<TRow>>,
  source: IncrementalView<TRow>
): IncrementalView<TRow> {
  const stated: Partial<IncrementalViewConfig<TRow>> = {
    ...incrementalViewConfig(source),
    ...definedConfigPatch(patch),
  };
  const keys = Object.keys(patch) as (keyof typeof patch)[];
  const cleared = keys.filter((key) => stated[key] === undefined);
  const mode = view === source ? "new record" : "in place";
  return reconfigureView(view, stated, cleared, mode);
}

/**
 * The groups on the snapshot attached to `rows`, after `patch` is applied. An
 * option stated as `undefined` is the one the snapshot was built with.
 *
 * Absent when the array has no snapshot, and when the attached view is not
 * one `createIncrementalView` built. A basic engine attaches its own
 * view to the same array; grouping builds that model itself. An attached
 * snapshot with no groups returns `undefined` as well.
 */
export function configuredIncrementalGroups<TRow>(
  rows: readonly TRow[],
  patch: Partial<IncrementalViewConfig<TRow>>
): IncrementalView<TRow>["groups"] {
  const incremental = incrementalViewOf<TRow>(rows);
  if (!incremental || !hasIncrementalSnapshot(incremental)) return undefined;
  // The engine reattaches its snapshot to these rows on every callback
  // refresh, as a new record over the same results. Grouping's derived
  // snapshot has to survive that, or a formatter change recomputes every
  // group aggregate.
  const cached = groupedSnapshots.get(rows);
  if (
    cached &&
    (sameIncrementalResults(cached.source, incremental) ||
      cached.view === incremental)
  ) {
    const next = regrouped(
      cached.view as IncrementalView<TRow>,
      patch,
      cached.source as IncrementalView<TRow>
    );
    groupedSnapshots.set(rows, { source: cached.source, view: next });
    return next.groups;
  }
  const next = regrouped(incremental, patch, incremental);
  groupedSnapshots.set(rows, { source: incremental, view: next });
  return next.groups;
}
