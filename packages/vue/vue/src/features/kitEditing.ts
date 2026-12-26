/** The editing entries every kit composes, drawn with the kit's own controls. */
import type { CellEditHandler } from "@adapttable/core";
import type { FeatureRender } from "@adapttable/core/binding";
import type { VNodeChild } from "vue";

import {
  batchEditing as bindingBatchEditing,
  dirtyIndicators,
  editHistory,
  editing as bindingEditing,
  type EditingOptions,
  rowEditing as bindingRowEditing,
} from "../editing";
import {
  type BatchEditingFactory,
  type EditingFactory,
  type EditingFamilyFactory,
  kitEditingFamily,
  type RowEditingFactory,
  type RowTypedListFactory,
} from "./kitFactories";
import {
  extendFeature,
  type RowTypedFactory,
  type StaticTableFeature,
} from "./tableFeature";

/**
 * Build a kit's `editing()`.
 *
 * @param draws - The kit's editable cell.
 * @returns The feature factory a table composes.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createKitEditing(
  ...draws: readonly FeatureRender<never, VNodeChild>[]
): RowTypedFactory<EditingFactory> {
  return ((onCellEdit, extras) =>
    extendFeature(
      bindingEditing(onCellEdit, extras),
      draws
    )) satisfies EditingFactory as RowTypedFactory<EditingFactory>;
}

/**
 * Build a kit's `rowEditing()`.
 *
 * @param draws - The kit's editable cell and its Save and Cancel.
 * @returns The feature factory a table composes.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createKitRowEditing(
  ...draws: readonly FeatureRender<never, VNodeChild>[]
): RowTypedFactory<RowEditingFactory> {
  return ((onRowEdit, extras) =>
    extendFeature(
      bindingRowEditing(onRowEdit, extras),
      draws
    )) satisfies RowEditingFactory as RowTypedFactory<RowEditingFactory>;
}

/**
 * Build a kit's `batchEditing()`.
 *
 * @param draws - The kit's editable cell and its batch bar.
 * @returns The feature factory a table composes.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createKitBatchEditing(
  ...draws: readonly FeatureRender<never, VNodeChild>[]
): RowTypedFactory<BatchEditingFactory> {
  return ((onBatchEdit, extras) =>
    extendFeature(
      bindingBatchEditing(onBatchEdit, extras),
      draws
    )) satisfies BatchEditingFactory as RowTypedFactory<BatchEditingFactory>;
}

/**
 * Build a kit's `editingFamily()`: cell editing, dirty marks, edit history and
 * the undo controls as one entry. Row and batch editing join beside it.
 *
 * @param editing - The kit's `editing()`.
 * @param undoRedoButtons - The kit's `undoRedoButtons()`.
 * @returns The factory of the feature list.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createKitEditingFamily(
  editing: EditingFactory,
  undoRedoButtons: () => StaticTableFeature
): RowTypedListFactory<EditingFamilyFactory> {
  return (<TRow>(
    onCellEdit: CellEditHandler<TRow>,
    extras?: EditingOptions<TRow>
  ) =>
    kitEditingFamily<TRow>(
      {
        editing: (save, more) => editing(save, more),
        dirtyIndicators,
        editHistory: () => editHistory(),
        undoRedoButtons,
      },
      onCellEdit,
      extras
    )) satisfies EditingFamilyFactory as RowTypedListFactory<EditingFamilyFactory>;
}
