/** Optional navigation models; no controller is imported by the default shell. */
import type { CellEdit, CellRange, SelectionStats } from "@adapttable/core";
import {
  type FeatureNotice,
  featureSlotKey,
  type FeatureStateKey,
  featureStateKey,
  FILL_HANDLE,
  type FillHandleCellSlotProps,
  type FindInTableState,
  GRID_FOCUS_ANNOUNCER,
  type GridFocusAnnouncerSlotProps,
  type GridFocusState,
} from "@adapttable/core/binding";
import type { ShallowRef } from "vue";

import type { RowNavigation, RowPartInput } from "../layout/modelChannels";

/**
 * Where the grid's focus and the find state are read. A feature publishes them
 * through `GRID_FOCUS_MODEL` and `FIND_MODEL`, which bring what draws the rows
 * with them.
 */
export const GRID_FOCUS_STATE = featureStateKey<GridFocusState>(
  "vue-grid-focus-model"
);
export const FIND_STATE = featureStateKey<FindInTableState>("vue-find-model");
type MakeRowNavigation<TRow> = (
  input: RowPartInput<TRow>
) => RowNavigation<TRow>;
/**
 * What draws the rows, under a key for each feature that brings it: one of
 * them taken out leaves the other's in place.
 */
export function gridNavigationKey<TRow>(): FeatureStateKey<
  MakeRowNavigation<TRow>
> {
  return featureStateKey("vue-grid-row-navigation");
}
export function findNavigationKey<TRow>(): FeatureStateKey<
  MakeRowNavigation<TRow>
> {
  return featureStateKey("vue-find-row-navigation");
}
/**
 * The notices of features that cannot run, kept by the features that raise
 * them. Unset until one does.
 */
export const FEATURE_NOTICES = featureStateKey<
  ShallowRef<readonly FeatureNotice[]>
>("vue-feature-notices");
export const SELECTION_STATS_MODEL = featureStateKey<SelectionStats | null>(
  "vue-selection-stats-model"
);
export const FIND_BUTTON = featureSlotKey<FindButtonControlProps>(
  "vue-find-button",
  { single: true }
);
export const FILL_HANDLE_CONTROL = featureSlotKey<
  FillHandleCellSlotProps<GridFocusState> & {
    readonly firstRowIndex?: number;
    readonly className?: string;
  }
>(FILL_HANDLE.id);
export interface FindButtonControlProps {
  readonly label: string;
  readonly onClick: () => void;
  readonly className?: string;
}
export interface CellNavigationOptions<TRow = unknown> {
  readonly onRangeChange?: (range: CellRange | null) => void;
  /** Ctrl/Cmd+X, after the clipboard accepted the copy. */
  readonly onCut?: (range: CellRange) => void;
  /** A paste into the selected cells. */
  readonly onPaste?: (edits: CellEdit<TRow>[]) => unknown;
  /** A fill from the selection's edge. */
  readonly onFill?: (edits: CellEdit<TRow>[]) => unknown;
}
export type { FindInTableState, GridFocusState };

export const GRID_ANNOUNCER = featureSlotKey<
  GridFocusAnnouncerSlotProps<GridFocusState> & { readonly className?: string }
>(GRID_FOCUS_ANNOUNCER.id, { single: true });
export type { CellRange };
