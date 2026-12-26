/** A kit's `selection()`: the binding's, with the kit's checkbox. */
import type { VNodeChild } from "vue";

import {
  selectionCheckboxDraw,
  type SelectionCheckboxDrawProps,
} from "../selection/selectionCheckboxSlot";
import { selection, type SelectionFeatureOptions } from "./headlessFactories";
import {
  extendFeature,
  type NoCall,
  type RowTypedFeature,
  type StaticTableFeature,
  type TableFeature,
} from "./tableFeature";

/**
 * A kit's `selection`.
 *
 * @public
 */
export interface AdapterSelectionFactory {
  (options?: Omit<SelectionFeatureOptions, "getId">): StaticTableFeature;
  /** The row is the table's own when the feature is written inside it. */
  <TRow>(...form: NoCall): RowTypedFeature<TRow>;
  /** Rows are selected by an id other than the row key. */
  <TRow>(
    options: SelectionFeatureOptions<TRow> & {
      readonly getId: (row: TRow) => string;
    }
  ): TableFeature<TRow>;
}

/**
 * Row selection drawn with a kit's own checkbox.
 *
 * @param draw - Draws the kit's checkbox, in the header, on a row and on a
 *   card.
 * @returns The kit's `selection`.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createAdapterSelectionFeature(
  draw: (props: SelectionCheckboxDrawProps) => VNodeChild
): AdapterSelectionFactory {
  const renders = [selectionCheckboxDraw(draw)];
  function kitSelection(
    options?: Omit<SelectionFeatureOptions, "getId">
  ): StaticTableFeature;
  function kitSelection<TRow>(...form: NoCall): RowTypedFeature<TRow>;
  function kitSelection<TRow>(
    options: SelectionFeatureOptions<TRow> & {
      readonly getId: (row: TRow) => string;
    }
  ): TableFeature<TRow>;
  function kitSelection<TRow>(
    options: SelectionFeatureOptions<TRow> = {}
  ): TableFeature<TRow> | StaticTableFeature {
    const { getId, ...shared } = options;
    return getId
      ? extendFeature(selection({ ...shared, getId }), renders)
      : extendFeature(selection(shared), renders);
  }
  return kitSelection;
}
