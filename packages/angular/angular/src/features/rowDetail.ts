import {
  type AdaptTableFeature,
  type MaybeSignal,
  type NestedTableFor,
  type Renderer,
  type RowDetailContext,
} from "@adapttable/angular";
import type { RowDetailOptions } from "@adapttable/core";
import { coreNestedTable, coreRowDetail } from "@adapttable/core/binding";

import { withFeatureModel } from "../featureModels";
import { rowDetailOver } from "../tree/rowDetailModel";

/**
 * What `rowDetail` and `nestedTable` take: the rows that start open, or the
 * open rows a host holds.
 *
 * @public
 */
export interface RowDetailFeatureOptions extends RowDetailOptions {
  /**
   * The ids of the open rows, held by the host. Pass a signal to follow
   * changes; clear with `[]`.
   */
  readonly expandedRowIds?: MaybeSignal<readonly string[]>;
  /** Told the next open ids whenever a panel opens or closes. */
  readonly onExpandedRowIdsChange?: (ids: string[]) => void;
}

/** Files the open rows' code, and the host's own ids beside what core reads. */
function withOpenRows(
  base: AdaptTableFeature,
  options: RowDetailFeatureOptions | undefined
): AdaptTableFeature {
  const feature = withFeatureModel(base, "rowDetailModel", rowDetailOver);
  if (!options) return feature;
  const { expandedRowIds, onExpandedRowIdsChange } = options;
  return {
    ...feature,
    apply: (input) => ({
      ...feature.apply?.(input),
      expandedRowIds,
      onExpandedRowIdsChange,
    }),
  };
}

/**
 * Render a panel under an expanded row.
 *
 * @param renderRowDetail - An `ng-template` or standalone component, handed
 *   the row.
 * @param options - See {@link RowDetailFeatureOptions}.
 * @returns The feature.
 *
 * @public
 */
export function rowDetail<TRow>(
  renderRowDetail: Renderer<RowDetailContext<TRow>>,
  options?: RowDetailFeatureOptions
): AdaptTableFeature {
  return withOpenRows(coreRowDetail(renderRowDetail, options), options);
}

/**
 * Render the kit's own table inside a row's detail panel.
 *
 * @param nested - The nested table for a row, or nothing for a row without.
 * @param options - See {@link RowDetailFeatureOptions}.
 * @returns The feature.
 *
 * @public
 */
export function nestedTable<TRow>(
  nested: NestedTableFor<TRow>,
  options?: RowDetailFeatureOptions
): AdaptTableFeature {
  return withOpenRows(coreNestedTable(nested, options), options);
}
