import { resolveFilterMode, resolvePinnedRows } from "@adapttable/core";
import {
  applyFeatureNoticesAttribute,
  chromeBodyRegion,
  chromeEmptyVariant,
  chromeFeatureNotices,
  chromeIsRefreshing,
  chromeShowFooter,
  clearChromeFilters,
  clearSearchAndFilters as clearSearchAndFiltersOf,
  defaultConfirm,
  responsiveColumns,
  tableErrorState,
  warnEditableWithoutWriter,
} from "@adapttable/core/binding";
import { parseGroupBy } from "@adapttable/core/grouping";
import { useCallback, useEffect, useMemo, useRef } from "react";

import { baseActiveFilterCount } from "./chrome/baseFilterCount";
import type { TableChrome } from "./chrome/tableChromeContract";
import { useHeaderStays } from "./chrome/useHeaderStays";
import type { ColumnDef } from "./columnDef";
import { flattenColumns } from "./columns/flattenColumnTree";
import {
  applyReactColumnNames,
  declaredReactColumnLayout,
} from "./columns/reactColumns";
import { resolveColumns } from "./columns/resolveColumns";
import { useFeatureSlotFilled, useFeatureState } from "./features/providers";
import { ROW_REORDER } from "./features/rowReorderKey";
import { SELECTION_LIVE } from "./features/slotKeys";
import { useDrawsCards } from "./layout/useDrawsCards";
import { useElementWidth } from "./layout/useElementWidth";
import type { ComposedTableProps } from "./props";
import { useStartingSelection } from "./selection/useStartingSelection";
import { useDataTable } from "./useDataTable/useDataTable";

export type { EditHistoryState } from "./editing/editHistory";
export type { ToolbarSlots } from "./props";
export type { SelectionState } from "./selection/useSelection";
export type { BulkAction, ConfirmHandler } from "@adapttable/core";
export type { FeatureNotice, FeatureNoticeKind } from "@adapttable/core";

/**
 * Assemble every piece of chrome a kit's toolbar and footer need.
 *
 * @public
 */
export function useTableChrome<TRow>(
  props: ComposedTableProps<TRow>
): TableChrome<TRow> {
  const {
    source,
    columns,
    rowKey,
    tableLabel,
    labels,
    featureLabels,
    dir,
    forceMobile,
    mobileBreakpoint,
    onRowsChange,
    bulkActions,
    selectionGetId,
    selectedIds: selectedIdsProp,
    filterLabels,
    onClearFilters,
    extraChips,
    activeFilterCount: activeFilterCountProp,
    confirm: confirmProp,
  } = props;

  const isMobile = useDrawsCards({ forceMobile, mobileBreakpoint });
  const confirm = confirmProp ?? defaultConfirm;
  // Composed selection holds the ids below the chrome and tells the host there.
  const onSelectionChange = useFeatureSlotFilled(SELECTION_LIVE)
    ? undefined
    : props.onSelectionChange;

  // Declarative defaults (auto headers, dot-path accessors) resolve once
  // here, so the layout, the column menu and the table all see them.
  const flattened = useMemo(() => flattenColumns(columns), [columns]);
  const declaredColumns = useMemo(
    () => resolveColumns(flattened.leaves, props.locale),
    [flattened.leaves, props.locale]
  );
  const persistedColumnNames =
    props.columnLayout !== undefined
      ? props.columnLayout.names
      : props.defaultColumnLayout?.names;
  const resolvedColumns = useMemo(
    () => applyReactColumnNames(declaredColumns, persistedColumnNames),
    [declaredColumns, persistedColumnNames]
  );

  // User column layout (hide/order/…) applied on top of the declared columns,
  // before device filtering inside useDataTable. The menu uses `allColumns`.
  // The chrome owns the root ref so both wiring paths measure the same
  // element: the width that decides progressive hiding has to be the table's
  // own, not the window's.
  const rootRef = useRef<HTMLDivElement>(null);
  const rootWidth = useElementWidth(
    rootRef,
    resolvedColumns.some((column) => column.responsivePriority !== undefined)
  );

  const columnLayout = useMemo(
    () => declaredReactColumnLayout(resolvedColumns),
    [resolvedColumns]
  );
  const viewSource = source;

  // Progressive hiding sits between the user's own hidden set and what is
  // rendered: it is a fact about the viewport, not a choice the user made,
  // so it never reaches the layout state, the URL or a saved view.
  const responsive = useMemo(
    () =>
      responsiveColumns<ColumnDef<TRow>>({
        columns: columnLayout.visibleColumns,
        // A card gives each column a line of its own, so it keeps them all.
        available: isMobile ? undefined : rootWidth,
        widths: columnLayout.state.widths,
      }),
    [
      columnLayout.visibleColumns,
      columnLayout.state.widths,
      isMobile,
      rootWidth,
    ]
  );

  const table = useDataTable<TRow>({
    source: viewSource,
    columns: responsive.columns,
    rowKey,
    tableLabel,
    labels,
    featureLabels,
    dir,
    forceMobile: isMobile,
    bulkActions,
    selectionGetId,
    selectedIds: selectedIdsProp,
    defaultSelectedIds: props.defaultSelectedIds,
    onSelectedIdsChange: onSelectionChange,
    filterLabels,
    multiSort: props.multiSort,
    searchDebounceMs: props.searchDebounceMs,
    locale: props.locale,
    fitColumns: props.fitColumns,
    // The user's dragged widths win over any share: they said what they wanted.
    columnWidths: columnLayout.state.widths,
  });

  useEffect(() => {
    onRowsChange?.(table.rows);
  }, [onRowsChange, table.rows]);

  useStartingSelection(
    table.selection,
    selectedIdsProp !== undefined,
    onSelectionChange
  );

  const activeFilterCount = baseActiveFilterCount(
    activeFilterCountProp,
    extraChips
  );

  const isPaged = source.paginationMode === "paged";

  const errorState = tableErrorState(viewSource);
  const body = chromeBodyRegion({
    isLoading: viewSource.isLoading,
    rowCount: viewSource.rows.length,
    isEmpty: table.isEmpty,
    isMobile,
  });
  const emptyVariant = chromeEmptyVariant({
    activeFilterCount,
    extra: source.extra,
    search: source.search,
  });
  const emptyUnderHeader = useHeaderStays({
    body,
    emptyVariant,
    headerFilters:
      resolveFilterMode(props.filtersMode, props.headerFilters) === "header",
    isMobile,
    failed: errorState !== undefined,
  });
  const isRefreshing = chromeIsRefreshing(source);

  // `onClearFilters` is a notification: the chrome performs the clear
  // itself, then tells the host. A host takes full control through
  // `source.clearExtras`.
  const clearFilters = useCallback(() => {
    clearChromeFilters(source, onClearFilters);
  }, [onClearFilters, source]);
  const clearSearchAndFilters = useCallback(() => {
    clearSearchAndFiltersOf(source, source.setSearch, onClearFilters);
  }, [onClearFilters, source]);

  // Grouping, tree, expansion and editing hooks live on their feature
  // entries. Base chrome leaves those fields empty; ChromeExtrasGate overlays
  // them when the matching feature is composed.
  const onCellEdit = props.onCellEdit;
  const hasEditableColumn = resolvedColumns.some((column) => column.editable);
  useEffect(() => {
    warnEditableWithoutWriter(hasEditableColumn, props);
  }, [hasEditableColumn, props]);

  const getRowId = selectionGetId ?? rowKey;

  const treeShaped =
    props.getChildren !== undefined || props.getParentId !== undefined;
  const editingRows = viewSource.rows;

  // See TableChrome.editingRows — extras overlay the grouped leaf set.

  // Whether row reorder is composed, for its notices; the shell reads the
  // reorder state the feature published.
  const requestedReorder = useFeatureState(ROW_REORDER) !== undefined;

  // A kit builds its body from these: the same totals stay the same object.
  // They frame rows, so a header without rows draws none.
  const pinnedRows = useMemo(() => {
    if (emptyUnderHeader) return undefined;
    const resolved = resolvePinnedRows(props.pinnedRows);
    return resolved.top.length > 0 || resolved.bottom.length > 0
      ? resolved
      : undefined;
  }, [props.pinnedRows, emptyUnderHeader]);

  const showFooter = chromeShowFooter(viewSource, props.pager);

  // What the host asked to group by, whatever composes the grouping engine.
  // The notice is the chrome's to raise: a table told to group by a key its
  // source cannot group on has to say so even when the feature that would
  // have done the grouping was never imported.
  const requestedGroupBy =
    props.groupBy === undefined ? source.groupBy : props.groupBy;
  const groupByKeys = useMemo(
    () => parseGroupBy(requestedGroupBy),
    [requestedGroupBy]
  );
  const featureNotices = useMemo(
    () =>
      chromeFeatureNotices({
        options: {
          virtualize: props.virtualize,
          pinnedRowIds: props.pinnedRowIds,
          onPinnedRowIdsChange: props.onPinnedRowIdsChange,
          onCellEdit,
          rowEditing: props.rowEditing,
          onRowEdit: props.onRowEdit,
          batchEditing: props.batchEditing,
          onBatchEdit: props.onBatchEdit,
          exportCsv: props.exportCsv,
        },
        source: {
          paginationMode: source.paginationMode,
          allFilteredRows: source.allFilteredRows,
          groups: source.groups,
          total: source.total,
          capabilities: source.capabilities,
        },
        groupByKeys,
        rowReorderRequested: requestedReorder,
        nestedArmed: treeShaped,
        hasEditableColumn,
        labels: table.labels,
      }),
    [
      props.virtualize,
      source.paginationMode,
      groupByKeys,
      source.allFilteredRows,
      source.groups,
      source.total,
      source.capabilities,
      props.pinnedRowIds,
      props.onPinnedRowIdsChange,
      requestedReorder,
      treeShaped,
      hasEditableColumn,
      onCellEdit,
      props.rowEditing,
      props.onRowEdit,
      props.batchEditing,
      props.onBatchEdit,
      props.exportCsv,
      table.labels,
    ]
  );

  useEffect(() => {
    applyFeatureNoticesAttribute(rootRef.current, featureNotices);
  });

  return {
    source: viewSource,
    table,
    columns: table.columns,
    isMobile,
    confirm,
    getRowId,
    isPaged,
    rootRef,
    droppedColumns: responsive.dropped,
    body,
    errorState,
    emptyVariant,
    emptyUnderHeader,
    isRefreshing,
    clearFilters,
    clearSearchAndFilters,
    pinnedRows,
    editingRows,
    showFooter,
    columnLayout,
    columnGroups: flattened.groups,
    allColumns: resolvedColumns,
    featureNotices,
  };
}

export type { ChromeBodyData } from "./virtual/chromeBodyShared";
