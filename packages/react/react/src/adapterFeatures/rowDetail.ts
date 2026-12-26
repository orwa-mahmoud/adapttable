import type { RowDetailOptions } from "@adapttable/core";
import { createElement } from "react";

import { extendFeature, slotRender } from "../features/providers";
import {
  nestedTable as coreNestedTable,
  rowDetail as coreRowDetail,
} from "../features/row-detail";
import {
  EXPAND_TOGGLE,
  type ExpandToggleSlotProps,
} from "../features/slotKeys";
import type { RowTypedFactory, TableFeature } from "../features/tableFeature";
import type { NestedTableFor } from "../tree/nestedTable";
import type { AdapterFeatureComponent } from "./component";

/**
 * Kit renderer for row and nested-table expansion.
 *
 * @public
 */
export interface AdapterRowDetailComponents {
  /** Expand/collapse control shown beside expandable rows. */
  readonly ExpandToggle: AdapterFeatureComponent<ExpandToggleSlotProps>;
}

/**
 * Row-detail factories bound to one kit's expansion control.
 *
 * @public
 */
export interface AdapterRowDetailFeatures {
  /** Render a panel under an expanded row. */
  readonly rowDetail: <TRow>(
    renderRowDetail: (row: TRow) => unknown,
    options?: RowDetailOptions
  ) => TableFeature<TRow>;
  /** Render a whole table inside an expanded row. */
  readonly nestedTable: <TRow>(
    nested: NestedTableFor<TRow>,
    options?: RowDetailOptions
  ) => TableFeature<TRow>;
}

/**
 * A kit's row-detail factories, with callbacks that take their row type from
 * the table they are written in.
 *
 * @public
 */
export interface RowTypedRowDetailFeatures extends AdapterRowDetailFeatures {
  /** Render a panel under an expanded row. */
  readonly rowDetail: RowTypedFactory<AdapterRowDetailFeatures["rowDetail"]>;
  /** Render a whole table inside an expanded row. */
  readonly nestedTable: RowTypedFactory<
    AdapterRowDetailFeatures["nestedTable"]
  >;
}

/**
 * Bind core's expansion lifecycle to one kit's expand control.
 *
 * @public
 */
export function createAdapterRowDetailFeatures(
  components: AdapterRowDetailComponents
): RowTypedRowDetailFeatures {
  const renders = [
    slotRender(EXPAND_TOGGLE, (props) =>
      createElement(components.ExpandToggle, props)
    ),
  ];

  const features: AdapterRowDetailFeatures = {
    rowDetail: (renderRowDetail, options) =>
      extendFeature(coreRowDetail(renderRowDetail, options), renders),
    nestedTable: (nested, options) =>
      extendFeature(coreNestedTable(nested, options), renders),
  };
  return features as RowTypedRowDetailFeatures;
}
