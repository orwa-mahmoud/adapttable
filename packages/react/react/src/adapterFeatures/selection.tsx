import type { BulkAction } from "@adapttable/core";
import {
  type NoCall,
  type SelectionFeatureOptions,
} from "@adapttable/core/binding";
import type { ComponentType } from "react";

import type { BulkBarChromeProps } from "../chrome/bulkBarChrome";
import {
  bulkActions as coreBulkActions,
  selection as coreSelection,
} from "../features/factories";
import {
  extendFeature,
  type FeatureProviderContribution,
  type FeatureRender,
  slotRender,
} from "../features/providers";
import { BULK_BAR } from "../features/slotKeys";
import {
  type RowTypedFeature,
  type StaticTableFeature,
  type TableFeature,
} from "../features/tableFeature";
import type { KitCheckboxProps } from "../kit/primitives";
import { ROW_CHECKBOX } from "../kit/rowCheckboxRegion";
import type { AdapterFeatureComponent } from "./component";

/**
 * Kit renderers for bulk actions.
 *
 * @public
 */
export interface AdapterBulkActionsComponents {
  /** The selection checkboxes, as `selection()` draws them. */
  readonly Checkbox: ComponentType<KitCheckboxProps>;
  /** The bar shown while rows are selected, from `createBulkBar`. */
  readonly BulkBar: AdapterFeatureComponent<BulkBarChromeProps>;
  /** As the second argument of `createAdapterSelectionFeature`. */
  readonly provider?: FeatureProviderContribution;
}

function checkboxDraw(
  Checkbox: ComponentType<KitCheckboxProps>
): FeatureRender<never> {
  return slotRender(ROW_CHECKBOX, (props) => <Checkbox {...props} />);
}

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
 * @param Checkbox - The kit's selection checkbox.
 * @param provider - What the kit mounts around a table whose rows are
 *   selected, for a library that draws the selection column itself.
 * @returns The kit's `selection`.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createAdapterSelectionFeature(
  Checkbox: ComponentType<KitCheckboxProps>,
  provider?: FeatureProviderContribution
): AdapterSelectionFactory {
  const renders = [checkboxDraw(Checkbox)];
  function selection<TRow>({
    getId,
    ...options
  }: SelectionFeatureOptions<TRow> = {}):
    TableFeature<TRow> | StaticTableFeature {
    const base = extendFeature<TRow>(
      getId ? coreSelection({ ...options, getId }) : coreSelection(options),
      renders
    );
    return provider ? { ...base, provider } : base;
  }
  return selection as typeof coreSelection;
}

/**
 * Bulk actions drawn with a kit's own checkbox and bar.
 *
 * @param components - The kit's selection checkbox and bulk bar.
 * @returns The kit's `bulkActions`.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createAdapterBulkActionsFeature({
  Checkbox,
  BulkBar,
  provider,
}: AdapterBulkActionsComponents): (
  actions: readonly BulkAction[]
) => StaticTableFeature {
  const renders = [
    checkboxDraw(Checkbox),
    slotRender(BULK_BAR, (props) => <BulkBar {...props} />),
  ];
  return (actions) => {
    const base = extendFeature(coreBulkActions(actions), renders);
    return provider ? { ...base, provider } : base;
  };
}
