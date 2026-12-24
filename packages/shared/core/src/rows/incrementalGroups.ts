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
  incrementalViewOf,
  sameIncrementalResults,
} from "./incremental";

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
 * `view` under `patch`. Grouping states every option it has, so one it states
 * as `undefined` is an option the host took away.
 */
function regrouped<TRow>(
  view: IncrementalView<TRow>,
  patch: Partial<IncrementalViewConfig<TRow>>
): IncrementalView<TRow> {
  const keys = Object.keys(patch) as (keyof typeof patch)[];
  const cleared = keys.filter((key) => patch[key] === undefined);
  return reconfigureView(view, patch, cleared, "in place");
}

/**
 * The groups on the snapshot attached to `rows`, after `patch` is applied. An
 * option stated as `undefined` is cleared.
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
    const next = regrouped(cached.view as IncrementalView<TRow>, patch);
    groupedSnapshots.set(rows, { source: cached.source, view: next });
    return next.groups;
  }
  const next = regrouped(incremental, patch);
  groupedSnapshots.set(rows, { source: incremental, view: next });
  return next.groups;
}
