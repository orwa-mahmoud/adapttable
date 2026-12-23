import {
  type SortLevel,
  type TableLabels,
  type TableSource,
} from "@adapttable/core";
import {
  resolveTableStatus,
  sortedColumnName,
  type TableStatusSignature,
} from "@adapttable/core/binding";
import {
  computed,
  effect,
  type Injector,
  type Signal,
  signal,
  untracked,
  type WritableSignal,
} from "@angular/core";

import type { ColumnDef } from "../columnDef";

/** Whether two sorts order the same columns the same way. */
function sameSort(
  a: readonly SortLevel[] | undefined,
  b: readonly SortLevel[] | undefined
): boolean {
  if (a === b) return true;
  return (
    a?.length === b?.length &&
    a?.every(
      (level, index) =>
        level.key === b?.[index]?.key && level.dir === b[index].dir
    ) === true
  );
}

/**
 * What the table announces after its rows settle. Only a move in the sort,
 * the count or the visible range can change the sentence, so a view-state
 * change that moves none of them leaves the region alone.
 *
 * Written every time, the empty result included: silence has to clear the
 * region, or a message repeated after a quiet settle never changes the text
 * and is never spoken. The table writes what else it has to say into the same
 * signal.
 */
export function trackTableStatus<TRow>(
  source: Signal<TableSource<TRow>>,
  labels: Signal<Required<TableLabels>>,
  columns: Signal<readonly ColumnDef<TRow>[]>,
  injector: Injector
): WritableSignal<string> {
  const inputs = computed(
    () => {
      const current = source();
      return {
        total: current.total,
        pageCount: current.pageCount,
        shown: current.rows.length,
        page: current.page,
        limit: current.limit,
        paged: current.paginationMode === "paged",
        sortBy: current.sortBy,
        sortDir: current.sortDir,
        sortLevels: current.sortLevels,
      };
    },
    {
      equal: (a, b) =>
        a.total === b.total &&
        a.pageCount === b.pageCount &&
        a.shown === b.shown &&
        a.page === b.page &&
        a.limit === b.limit &&
        a.paged === b.paged &&
        a.sortBy === b.sortBy &&
        a.sortDir === b.sortDir &&
        sameSort(a.sortLevels, b.sortLevels),
    }
  );
  const announcement = signal("");
  let previous: TableStatusSignature | undefined;
  effect(
    () => {
      const current = inputs();
      untracked(() => {
        const next = resolveTableStatus(
          {
            ...current,
            labels: labels(),
            columnName: (key) => sortedColumnName(columns(), key),
          },
          previous
        );
        previous = next.signature;
        announcement.set(next.announcement);
      });
    },
    { injector }
  );
  return announcement;
}
