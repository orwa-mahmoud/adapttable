/**
 * Editing feature factories for Angular: cell, row and batch editing, and
 * the marks on unsaved edits, over core's binding factories.
 */
import {
  type AdaptTableFeature,
  type BatchEditHandler,
  type CellEditHandler,
  type ColumnDef,
  type DirtyEdits,
  editableCellController,
  EDITING_VIEW_CODE,
  editingBundleFor,
  FEATURE_IMPLEMENTATIONS,
  featureOptionsOf,
  type RowEditHandler,
  SURFACE_EDITING,
  SURFACE_HANDLES,
  SURFACE_OCCUPIED,
} from "@adapttable/angular";
import type {
  EditConflictHandler,
  EditingOptions as CoreEditingOptions,
} from "@adapttable/core";
import {
  coreBatchEditing,
  coreDirtyIndicators,
  coreEditing,
  coreRowEditing,
} from "@adapttable/core/binding";
import { computed } from "@angular/core";

import { withFeatureCode } from "../featureCode";
import { withFeatureNotices } from "./featureNotices";

/**
 * What `editing`, `rowEditing` and `batchEditing` take beside their write
 * handler: core's editing options and Angular's dirty-edit observer.
 *
 * @public
 */
export type EditingOptions<TRow = unknown> = CoreEditingOptions<TRow> & {
  /** Unsaved-edit count and confirmation operations, on mount and on change. */
  readonly onDirtyChange?: (dirty: DirtyEdits) => void;
};

/**
 * A cell-editing feature that also carries the host's write.
 */
interface EditingFeature<TRow> extends AdaptTableFeature {
  readonly onCellEdit: CellEditHandler<TRow>;
}

/** A feature that brings the code the table builds editing from. */
function withEditingImplementation(
  feature: AdaptTableFeature
): AdaptTableFeature {
  return withFeatureCode(
    withFeatureCode(
      withFeatureCode(
        withFeatureNotices(feature),
        FEATURE_IMPLEMENTATIONS.editing,
        editingBundleFor
      ),
      FEATURE_IMPLEMENTATIONS.editableCell,
      editableCellController
    ),
    FEATURE_IMPLEMENTATIONS.editingView,
    EDITING_VIEW_CODE
  );
}

/**
 * Edit a single cell in place.
 *
 * @param onCellEdit - The host's write for a committed edit.
 * @param extras - Optional lifecycle observers merged into the feature patch;
 *   `injectCellEditing` reads `onEditStart` / `onEditCancel`, and the
 *   editing bundle's lifecycle carries `onEditCommit`.
 * @returns The feature.
 *
 * @public
 */
export function editing<TRow>(
  onCellEdit: CellEditHandler<TRow>,
  extras: EditingOptions<TRow> = {}
): AdaptTableFeature {
  const extraValues: readonly unknown[] = Object.values(extras);
  return withEditingImplementation({
    ...coreEditing(onCellEdit, extras),
    onCellEdit,
    // The editing bundle is built from these: another save callback or
    // lifecycle replaces it, the same ones declared again keep it.
    dependencies: [onCellEdit, ...extraValues],
    mount(context) {
      const occupied = context.state.get(SURFACE_OCCUPIED)();
      if (occupied?.editing) return;
      const handles = context.injector.get(SURFACE_HANDLES, null);
      if (!handles) return;
      const options = featureOptionsOf(handles.features);
      const editing = editingBundleFor<TRow>({
        live: computed(() => {
          const current = featureOptionsOf(handles.features);
          return {
            rows: handles.viewSource().rows as readonly TRow[],
            columns: handles.table.allColumns() as readonly ColumnDef<TRow>[],
            rowKey: handles.table.rowKey,
            rowVersion: current.rowVersion as
              ((row: TRow) => number) | undefined,
            editConflictPolicy: current.editConflictPolicy as
              "ask" | "keep" | "take" | undefined,
            onEditConflict: current.onEditConflict as
              EditConflictHandler<TRow> | undefined,
          };
        }),
        featureOptions: options,
        activation: computed(
          () => options.editActivation as "doubleClick" | "click" | undefined
        ),
        columns: computed(
          () => handles.table.allColumns() as readonly ColumnDef<TRow>[]
        ),
        get featureHost() {
          return handles.table.featureHost;
        },
        labels: handles.table.labels,
        injector: context.injector,
      });
      if (editing === undefined) return;
      context.state.set(SURFACE_EDITING, editing);
      return () => {
        context.state.set(SURFACE_EDITING, undefined);
      };
    },
  } as EditingFeature<TRow>);
}

/**
 * Edit a whole row at once.
 *
 * @param onRowEdit - The host's write for a committed row patch.
 * @param extras - Optional lifecycle observers merged into the feature patch.
 * @returns The feature.
 *
 * @public
 */
export function rowEditing<TRow>(
  onRowEdit: RowEditHandler<TRow>,
  extras: EditingOptions<TRow> = {}
): AdaptTableFeature {
  return withEditingImplementation(coreRowEditing(onRowEdit, extras));
}

/**
 * Collect edits and save them in one batch.
 *
 * @param onBatchEdit - The host's write for every pending row.
 * @param extras - Optional lifecycle observers merged into the feature patch.
 * @returns The feature.
 *
 * @public
 */
export function batchEditing<TRow>(
  onBatchEdit: BatchEditHandler<TRow>,
  extras: EditingOptions<TRow> = {}
): AdaptTableFeature {
  return withEditingImplementation(coreBatchEditing(onBatchEdit, extras));
}

/**
 * Marks on the cells and rows that hold unsaved edits.
 *
 * Marks follow the edits an editing feature makes, and that feature brings
 * the editing code; this one only turns the marks on.
 *
 * @returns The feature.
 *
 * @public
 */
export function dirtyIndicators(): AdaptTableFeature {
  return coreDirtyIndicators();
}

export type {
  BatchEditHandler,
  CellEditHandler,
  RowEditHandler,
} from "@adapttable/angular";
