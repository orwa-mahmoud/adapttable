/**
 * Row detail / nested table — expansion chrome.
 *
 * The expansion hook and the nested-table renderer live on this entry.
 * Both {@link rowDetail} and {@link nestedTable} fill `EXPANSION_LIVE`.
 */

import type { RowDetailOptions } from "@adapttable/core";
import {
  type CoreFeature,
  coreNestedTable,
  coreRowDetail,
} from "@adapttable/core/binding";
import { type ReactNode, useMemo } from "react";

import { useRowExpansion } from "../rows/useRowExpansion";
import { nestedTableDetail, type NestedTableFor } from "../tree/nestedTable";
import { FeatureStateScope } from "./featureState";
import { slotRender } from "./providers";
import {
  type ChromeExtraDraw,
  type ChromeExtraSlotProps,
  EXPANSION_LIVE,
} from "./slotKeys";
import { ROW_DETAIL_STATE, type RowDetailState } from "./stateKeys";
import type { NoCall, RowTypedFeature, TableFeature } from "./tableFeature";

function LiveExpansion<TRow>({
  chrome,
  props,
  children,
}: Readonly<ChromeExtraSlotProps<TRow>>): ReactNode {
  const expansionState = useRowExpansion(props.defaultExpandedRowIds, {
    expandedRowIds: props.expandedRowIds,
    onExpandedRowIdsChange: props.onExpandedRowIdsChange,
  });
  const { nestedTable, density, labels: hostLabels } = props;
  const hostRenderRowDetail = props.renderRowDetail;
  const renderRowDetail = useMemo(
    () =>
      nestedTableDetail({
        nestedTable,
        renderRowDetail: hostRenderRowDetail,
        parent: { density, labels: hostLabels },
      }),
    [nestedTable, hostRenderRowDetail, density, hostLabels]
  );
  const detail = useMemo(
    () =>
      renderRowDetail
        ? { render: renderRowDetail, expansion: expansionState }
        : undefined,
    [renderRowDetail, expansionState]
  );
  return (
    <FeatureStateScope
      stateKey={ROW_DETAIL_STATE}
      value={detail as RowDetailState | undefined}
    >
      {children(chrome)}
    </FeatureStateScope>
  );
}

/**
 * What `rowDetail` and `nestedTable` take: which panels start open, and the
 * pair for an app that holds the open rows.
 *
 * @public
 */
export interface RowDetailFeatureOptions extends RowDetailOptions {
  /** The open rows, for an app that holds them. */
  readonly expandedRowIds?: readonly string[];
  /** Told of the open rows after each change. */
  readonly onExpandedRowIdsChange?: (ids: string[]) => void;
}

/** A detail feature that also carries who holds the open rows. */
function withOpenRows<TRow>(
  feature: CoreFeature<TRow>,
  options: RowDetailFeatureOptions | undefined
): TableFeature<TRow> {
  return {
    ...feature,
    apply: (input) => ({
      ...feature.apply?.(input),
      expandedRowIds: options?.expandedRowIds,
      onExpandedRowIdsChange: options?.onExpandedRowIdsChange,
    }),
    renders: [expansionRender],
  };
}

const expansionRender = slotRender<ChromeExtraDraw>(EXPANSION_LIVE, (props) => (
  <LiveExpansion {...props} />
));

/** The row is the table's own when the feature is written inside it. @public */
export function rowDetail<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/**
 * Render a panel under an expanded row.
 *
 * @public
 */
export function rowDetail<TRow>(
  renderRowDetail: (row: TRow) => unknown,
  options?: RowDetailFeatureOptions
): TableFeature<TRow>;
export function rowDetail<TRow>(
  renderRowDetail: (row: TRow) => unknown,
  options?: RowDetailFeatureOptions
): TableFeature<TRow> {
  return withOpenRows(coreRowDetail<TRow>(renderRowDetail, options), options);
}

/** The row is the table's own when the feature is written inside it. @public */
export function nestedTable<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/**
 * Render a whole table inside a row's detail panel.
 *
 * @public
 */
export function nestedTable<TRow>(
  nested: NestedTableFor<TRow>,
  options?: RowDetailFeatureOptions
): TableFeature<TRow>;
export function nestedTable<TRow>(
  nested: NestedTableFor<TRow>,
  options?: RowDetailFeatureOptions
): TableFeature<TRow> {
  return withOpenRows(coreNestedTable<TRow>(nested, options), options);
}
