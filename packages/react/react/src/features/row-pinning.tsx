/**
 * Row pinning — `@adapttable/<kit>/row-pinning`.
 *
 * The pin state machine and its URL lists live on this entry. A table
 * that never imports it never carries those hooks. They mount in-tree
 * through `PINNING_LIVE`.
 */

import { ACTIONS_COLUMN_KEY } from "@adapttable/core";
import {
  coreRowPinning,
  devWarn,
  rowPinningBlockedWarning,
  rowPinningControl,
  rowPinningRequested,
  rowPinningUrlSync,
  withRowPinActions,
} from "@adapttable/core/binding";
import { type ReactNode, useEffect, useMemo } from "react";

import { NO_ROW_MUTATIONS, type RowMutationsState } from "../rows/rowMutations";
import {
  type RowPinLabels,
  type RowPinningState,
  type RowPinState,
  useRowPinning,
} from "../rows/rowPinning";
import { useRowPinningUrlState } from "../url/useRowPinningUrlState";
import { FEATURE_NOTICES_RENDER } from "./featureNotices";
import { FeatureStateScope, useFeatureState } from "./featureState";
import { slotRender } from "./providers";
import {
  type ChromeExtraDraw,
  type ChromeExtraSlotProps,
  PINNING_LIVE,
} from "./slotKeys";
import {
  GROUPING_STATE,
  ROW_ACTIONS_STATE,
  ROW_PINNING_STATE,
  type RowActionsState,
  TREE_STATE,
} from "./stateKeys";
import type { StaticTableFeature } from "./tableFeature";
import { useViewSliceOptions } from "./urlStateKey";

function useLiveRowPinning<TRow>(options: {
  requested: boolean;
  blocked: boolean;
  pinnedRowIds?: RowPinState;
  onPinnedRowIdsChange?: (next: RowPinState) => void;
  getRowId: (row: TRow) => string;
  labels: RowPinLabels;
}): RowPinningState<TRow> | undefined {
  const { requested, blocked, labels } = options;
  const warning = rowPinningBlockedWarning(requested, blocked);
  useEffect(() => {
    if (warning !== undefined) devWarn(warning);
  }, [warning]);
  const enabled = requested && !blocked;
  const state = useRowPinning<TRow>({
    enabled,
    pinnedRowIds: options.pinnedRowIds,
    onPinnedRowIdsChange: options.onPinnedRowIdsChange,
    getRowId: options.getRowId,
    labels,
  });
  return enabled ? state : undefined;
}

function LivePinning<TRow>({
  chrome,
  props,
  children,
}: Readonly<ChromeExtraSlotProps<TRow>>): ReactNode {
  const requested = rowPinningRequested(props);
  const slice = useViewSliceOptions();
  const pinUrl = useRowPinningUrlState({
    ...slice,
    urlSync: rowPinningUrlSync({
      urlSync: slice.urlSync,
      requested,
      pinnedRowIds: props.pinnedRowIds,
    }),
  });
  const { pinnedRowIds, onPinnedRowIdsChange } = rowPinningControl({
    requested,
    pinnedRowIds: props.pinnedRowIds,
    onPinnedRowIdsChange: props.onPinnedRowIdsChange,
    urlPinnedRowIds: pinUrl.pinnedRowIds,
    writeUrl: pinUrl.onPinnedRowIdsChange,
  });
  const groupingArmed = useFeatureState(GROUPING_STATE) !== undefined;
  const treeArmed = useFeatureState(TREE_STATE) !== undefined;
  // Every row holds the actions, so they stay the same objects until a pin, a
  // label or the host's own actions change.
  const { pinToTop, pinToBottom, unpinRow } = chrome.table.labels;
  const labels = useMemo(
    () => ({ pinToTop, pinToBottom, unpinRow }),
    [pinToTop, pinToBottom, unpinRow]
  );
  const rowPinning = useLiveRowPinning({
    requested,
    blocked: groupingArmed || treeArmed,
    pinnedRowIds,
    onPinnedRowIdsChange,
    getRowId: chrome.getRowId,
    labels,
  });
  // Pin entries ride the same trailing column as the host's row actions, so
  // they are appended rather than given a column of their own.
  const upstream = useFeatureState(ROW_ACTIONS_STATE) as
    RowActionsState<TRow> | undefined;
  const actionsHidden = chrome.columnLayout.isHidden(ACTIONS_COLUMN_KEY);
  const actions = useMemo(
    (): RowActionsState<TRow> => ({
      rowMutations:
        upstream?.rowMutations ?? (NO_ROW_MUTATIONS as RowMutationsState<TRow>),
      ...withRowPinActions({
        rowActions: upstream?.rowActions,
        hasRowActions: upstream?.hasRowActions ?? false,
        pinning: rowPinning !== undefined,
        pins: rowPinning?.actions ?? [],
        actionsHidden,
      }),
    }),
    [upstream, rowPinning, actionsHidden]
  );
  return (
    <FeatureStateScope stateKey={ROW_PINNING_STATE} value={rowPinning}>
      <FeatureStateScope stateKey={ROW_ACTIONS_STATE} value={actions}>
        {children(chrome)}
      </FeatureStateScope>
    </FeatureStateScope>
  );
}

const DRAWS = [
  /* @__PURE__ */ slotRender<ChromeExtraDraw>(PINNING_LIVE, (props) => (
    <LivePinning {...props} />
  )),
  FEATURE_NOTICES_RENDER,
];

/**
 * Let rows be pinned to the top or bottom.
 *
 * A bare `rowPinning()` runs uncontrolled: the table holds the lists,
 * `urlState()` writes them to the address as `rowPin`, and Saved Views keep
 * them. Pass `pinnedRowIds` to control the lists, or `onPinnedRowIdsChange`
 * to observe them.
 *
 * @public
 */
export function rowPinning(
  options: {
    pinnedRowIds?: RowPinState;
    onPinnedRowIdsChange?: (next: RowPinState) => void;
  } = {}
): StaticTableFeature {
  return {
    ...coreRowPinning(options),
    renders: DRAWS,
  };
}
