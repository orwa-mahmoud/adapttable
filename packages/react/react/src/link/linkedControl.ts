/**
 * A host control read from a table link, kept while its data is unchanged.
 *
 * The link publishes after every table render, and a render builds a new
 * view object. A host that re-renders on every publish re-renders its table,
 * which publishes again: the control a hook hands back changes only when
 * what it shows changes, so that loop ends after one round.
 */
import type { TableLink, TableRuntimeView } from "@adapttable/core/binding";
import { useCallback, useRef, useSyncExternalStore } from "react";

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Whether two controls show the same data. Functions are not data: a
 * control's setters are rebuilt with every view.
 *
 * @param a - One control, or a value inside it.
 * @param b - The other.
 * @returns `true` when every non-function value is equal, recursively.
 */
export function sameControlData(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a === "function" && typeof b === "function") return true;
  if (Array.isArray(a)) {
    return (
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((item, index) => sameControlData(item, b[index]))
    );
  }
  if (isRecord(a) && isRecord(b)) {
    const keys = Object.keys(a);
    return (
      keys.length === Object.keys(b).length &&
      keys.every(
        (key) => Object.hasOwn(b, key) && sameControlData(a[key], b[key])
      )
    );
  }
  return false;
}

/**
 * The control `read` builds from the link's latest view, redrawn only when
 * its data changes.
 *
 * @param link - The table link.
 * @param read - Builds the control from a view; keep it stable across renders.
 * @returns The control.
 */
export function useLinkedControl<TRow, TControl>(
  link: TableLink<TRow>,
  read: (view: TableRuntimeView<TRow> | undefined) => TControl
): TControl {
  const kept = useRef<{ readonly control: TControl } | undefined>(undefined);
  const snapshot = useCallback((): TControl => {
    const next = read(link.current());
    const previous = kept.current;
    if (previous !== undefined && sameControlData(previous.control, next)) {
      return previous.control;
    }
    kept.current = { control: next };
    return next;
  }, [link, read]);
  return useSyncExternalStore(link.subscribe, snapshot, snapshot);
}
