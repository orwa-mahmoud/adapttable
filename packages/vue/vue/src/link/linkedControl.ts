/**
 * A host control read from a table link, kept while its data is unchanged.
 *
 * The table publishes a new view after each of its updates, and a component
 * that draws its table beside the control hands the table new options each
 * time it is drawn. A control replaced with every view would draw that
 * component again without end; one replaced when its data changes does not.
 */
import { isRecord } from "@adapttable/core/binding";
import {
  computed,
  type ComputedRef,
  type ShallowRef,
  shallowRef,
  watch,
} from "vue";

import type { FilterOptionsState } from "../filters/filterModels";

/**
 * Whether two controls show the same data. Functions are not data: a
 * control's setters are made again with every view.
 */
function sameControlData(previous: unknown, next: unknown): boolean {
  if (Object.is(previous, next)) return true;
  if (typeof previous === "function" && typeof next === "function") return true;
  if (Array.isArray(previous))
    return (
      Array.isArray(next) &&
      previous.length === next.length &&
      previous.every((item, index) => sameControlData(item, next[index]))
    );
  if (!isRecord(previous) || !isRecord(next)) return false;
  const keys = Object.keys(previous);
  return (
    keys.length === Object.keys(next).length &&
    keys.every(
      (key) =>
        Object.hasOwn(next, key) && sameControlData(previous[key], next[key])
    )
  );
}

/**
 * The control `read` builds, replaced only when its data changes. Its setters
 * may belong to an earlier view: call the ones `read` returns now.
 *
 * @param read - Builds the control from the link's latest view.
 */
export function useLinkedControl<TControl>(
  read: () => TControl
): ComputedRef<TControl> {
  return computed<TControl>((previous) => {
    const next = read();
    return previous !== undefined && sameControlData(previous, next)
      ? previous
      : next;
  });
}

/**
 * A filter's loaded choices, kept on screen while the same choices load again.
 * A filter written where its table is drawn brings a new loader with each
 * draw, and showing that load would draw the component, and load, once more.
 *
 * @param loaded - The choices as their loader reports them.
 */
export function useSettledOptions(
  loaded: ComputedRef<FilterOptionsState>
): Readonly<ShallowRef<FilterOptionsState>> {
  const settled = shallowRef(loaded.value);
  let answered = false;
  watch(
    loaded,
    (next, previous) => {
      if (next.loading && answered) return;
      if (previous.loading && !next.loading) answered = true;
      const { options, loading } = settled.value;
      if (loading !== next.loading || !sameControlData(options, next.options))
        settled.value = next;
    },
    { flush: "sync" }
  );
  return settled;
}
