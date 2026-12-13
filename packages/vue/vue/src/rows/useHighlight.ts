/**
 * Marking a row or a cell for a moment — after an edit, a patch, a jump to
 * it — over `@adapttable/core`'s highlight store.
 */
import type { HighlightedCell } from "@adapttable/core";
import {
  createHighlightStore,
  highlightCellKey,
  highlightDuration,
} from "@adapttable/core/binding";
import {
  computed,
  type MaybeRefOrGetter,
  onScopeDispose,
  type Ref,
  toValue,
  watch,
} from "vue";

import { usePrefersReducedMotion } from "../hooks/media";
import { useExternalStore } from "../store";

/**
 * Row and cell marks, read through refs.
 *
 * @public
 */
export interface Highlight {
  /** Mark a row. Repeating it restarts the clock rather than stacking. */
  readonly flashRow: (rowId: string) => void;
  /** Mark one cell. */
  readonly flashCell: (cell: HighlightedCell) => void;
  /** Drop every mark now. */
  readonly clear: () => void;
  /** Whether this row is marked. Reactive where it is read. */
  readonly isRowHighlighted: (rowId: string) => boolean;
  /** Whether this cell is marked. Reactive where it is read. */
  readonly isCellHighlighted: (rowId: string, columnKey: string) => boolean;
  /**
   * Whether the mark should animate — false when the reader asked for
   * reduced motion, when the mark still appears but does not move.
   */
  readonly animated: Readonly<Ref<boolean>>;
}

/**
 * Marks for rows and cells that fade on their own; shorter when the reader
 * prefers reduced motion.
 *
 * @param enabled - Whether marks are made at all, as a value, ref or getter.
 * @returns See {@link Highlight}.
 *
 * @public
 */
export function useHighlight(enabled: MaybeRefOrGetter<boolean>): Highlight {
  const reduced = usePrefersReducedMotion();
  const options = computed(() => ({
    enabled: toValue(enabled),
    durationMs: highlightDuration(reduced.value),
  }));
  const store = createHighlightStore(options.value);
  watch(options, (next) => store.configure(next), { flush: "sync" });
  const marks = useExternalStore(store);
  // Timers must not outlive the table.
  onScopeDispose(store.dispose);
  return {
    flashRow: store.flashRow,
    flashCell: store.flashCell,
    clear: store.clear,
    isRowHighlighted: (rowId) => marks.value.rows.has(rowId),
    isCellHighlighted: (rowId, columnKey) =>
      marks.value.cells.has(highlightCellKey(rowId, columnKey)),
    animated: computed(() => toValue(enabled) && !reduced.value),
  };
}
