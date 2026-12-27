/**
 * The live selection a table draws. `selection()` and `bulkActions()` carry
 * this function, so a table without selectable rows never loads it.
 */
import {
  sourceCapabilities,
  type TableLabels,
  type TableSource,
} from "@adapttable/core";
import { selectionResetKey } from "@adapttable/core/binding";
import { computed, type Injector, type Signal } from "@angular/core";

import { type MaybeSignalOptional, readMaybe } from "../store";
import {
  entriesBySelectionId,
  selectionOfBranches,
  type SelectionTree,
} from "./branches";
import { injectSelection, type RowSelection } from "./selection";

/** What a selection feature writes. */
interface SelectionPatch<TRow> {
  readonly selectionGetId?: (row: TRow) => string;
  readonly selectedIds?: MaybeSignalOptional<readonly string[]>;
  readonly defaultSelectedIds?: readonly string[];
  readonly onSelectionChange?: (ids: string[]) => void;
  /** Set by `tree()`: ticking a row ticks everything under it. */
  readonly selectDescendants?: boolean;
}

/**
 * Selects rows over a table's source. The options are read live, so the
 * selection outlives a change of features.
 *
 * @param table - The merged feature options, the source, the row key, the
 *   labels and the injector whose lifetime the selection follows.
 * @returns The selection the table draws.
 *
 * @public
 */
export function selectionModel<TRow>(table: {
  readonly options: Signal<Readonly<Record<string, unknown>>>;
  readonly source: Signal<TableSource<TRow>>;
  /**
   * The rows select-all covers, when the table shows more than the source's
   * page: a grouped table shows every filtered row.
   */
  readonly rows?: Signal<readonly TRow[]>;
  /** The tree the rows are drawn as, while there is one. */
  readonly tree?: Signal<SelectionTree<TRow> | undefined>;
  readonly rowKey: (row: TRow) => string;
  readonly labels: Signal<TableLabels | undefined>;
  readonly injector: Injector;
}): RowSelection {
  const { source, labels, injector, tree } = table;
  const options = table.options as Signal<SelectionPatch<TRow>>;
  const own = injectSelection<TRow>({
    // Select all covers the rows a tree shows, not its roots alone.
    rows: computed(
      () =>
        tree?.()?.entries.map((entry) => entry.row) ??
        table.rows?.() ??
        source().rows
    ),
    rowKey: (row) => (options().selectionGetId ?? table.rowKey)(row),
    selectedIds: computed(() => {
      const ids = options().selectedIds;
      return ids === undefined ? undefined : readMaybe(ids);
    }),
    defaultSelectedIds: options().defaultSelectedIds,
    onSelectionChange: (ids) => options().onSelectionChange?.(ids),
    labels,
    acrossPages: computed(() => sourceCapabilities(source()).selectAcrossPages),
    resetKey: computed(() => selectionResetKey(source())),
    injector,
  });
  return selectionOfBranches(
    own,
    computed(() => {
      const drawn = tree?.();
      const { selectDescendants, selectionGetId } = options();
      if (!drawn || selectDescendants !== true) return undefined;
      return selectionGetId
        ? entriesBySelectionId(drawn, selectionGetId)
        : drawn.entries;
    })
  );
}
