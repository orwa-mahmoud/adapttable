import type { ColumnLayoutState } from "@adapttable/core";
import { getDirection } from "@adapttable/i18n";
import { DataTable } from "@adapttable/mantine";
import { bulkActions as bulkActions_ } from "@adapttable/mantine/bulk-actions";
import { cards } from "@adapttable/mantine/cards";
import { cellNavigation as cellNavigation_ } from "@adapttable/mantine/cell-navigation";
import { collapsibleColumnGroups as columnGroups_ } from "@adapttable/mantine/column-groups";
import { columnMenu as columnMenu_ } from "@adapttable/mantine/column-menu";
import { columnSelectionCheckbox as columnSelection_ } from "@adapttable/mantine/column-selection";
import { commandPalette as commandPalette_ } from "@adapttable/mantine/command-palette";
import { contextMenu as contextMenu_ } from "@adapttable/mantine/context-menu";
import { densityChooser as densityChooser_ } from "@adapttable/mantine/density";
import {
  batchEditing as batchEditing_,
  editHistory as editHistory_,
  editing as editing_,
  rowEditing as rowEditing_,
  undoRedoButtons as undoRedoButtons_,
} from "@adapttable/mantine/editing";
import { exportCsv as exportCsv_ } from "@adapttable/mantine/export";
import {
  filters as filters_,
  filterTypes as filterTypes_,
} from "@adapttable/mantine/filters";
import { findInTable as findInTable_ } from "@adapttable/mantine/find-in-table";
import { fullscreen as fullscreen_ } from "@adapttable/mantine/fullscreen";
import { groupingPanel as groupingPanel_ } from "@adapttable/mantine/grouping-panel";
import { headerFilters as headerFilters_ } from "@adapttable/mantine/header-filters";
import { nestedTable as nestedTable_ } from "@adapttable/mantine/nested-table";
import { print as print_ } from "@adapttable/mantine/print";
import { resizableColumns as resizableColumns_ } from "@adapttable/mantine/resizable-columns";
import { rowActions as rowActions_ } from "@adapttable/mantine/row-actions";
import { rowPinning } from "@adapttable/mantine/row-pinning";
import { rowReorder as rowReorder_ } from "@adapttable/mantine/row-reorder";
import { savedViews as savedViews_ } from "@adapttable/mantine/saved-views";
import { search } from "@adapttable/mantine/search";
import { selection as selection_ } from "@adapttable/mantine/selection";
import { sidePanel as sidePanel_ } from "@adapttable/mantine/side-panel";
import {
  selectionStats as selectionStats_,
  statusBar as statusBar_,
} from "@adapttable/mantine/status-bar";
import { tree as tree_ } from "@adapttable/mantine/tree";
import { urlState } from "@adapttable/mantine/url-state";
import type {
  ColumnDef,
  FeatureProps,
  NestedTableDefaults,
} from "@adapttable/react";

import type { MobileDataState } from "../shared/mobileScenario";
import { kitChromeFeatures } from "./chromeFeatures";

/** This kit's factories, handed to the shared builder. */
const KIT_CHROME = {
  cards,
  search,
  urlState,
  cellNavigation: cellNavigation_,
  columnSelectionCheckbox: columnSelection_,
  densityChooser: densityChooser_,
  batchEditing: batchEditing_,
  editHistory: editHistory_,
  editing: editing_,
  groupingPanel: groupingPanel_,
  rowEditing: rowEditing_,
  rowReorder: rowReorder_,
  tree: tree_,
  exportCsv: exportCsv_,
  fullscreen: fullscreen_,
  headerFilters: headerFilters_,
  nestedTable: nestedTable_,
  print: print_,
  resizableColumns: resizableColumns_,
  rowActions: rowActions_,
  rowPinning,
  savedViews: savedViews_,
  undoRedoButtons: undoRedoButtons_,
  bulkActions: bulkActions_,
  collapsibleColumnGroups: columnGroups_,
  columnMenu: columnMenu_,
  commandPalette: commandPalette_,
  contextMenu: contextMenu_,
  filters: filters_,
  filterTypes: filterTypes_,
  findInTable: findInTable_,
  selection: selection_,
  selectionStats: selectionStats_,
  sidePanel: sidePanel_,
  statusBar: statusBar_,
};
import {
  Avatar,
  Badge,
  DirectionProvider,
  MantineProvider,
  Progress,
  Stack,
  Text,
} from "@mantine/core";

import {
  type AvatarCellProps,
  DEMO_ORDER_COLUMNS,
  type DemoCells,
  demoConfirm,
  demoFilterTypes,
  type DemoOrder,
  demoOrders,
  LIVE_DEFAULT_LAYOUT,
  type LoadCellProps,
  type Locale,
  makeActions,
  makeBulkActions,
  makeColumns,
  makeWideColumns,
  nestedOpenIds,
  type Person,
  type StatusCellProps,
  statusTone,
  strings,
} from "../data";
import {
  type DataMode,
  DemoBody,
  type Density,
  type Failure,
  type FiltersUi,
  type PageMode,
  showsRowActions,
} from "../Demo";
import { useDemoFilterDefs } from "../demoFilters";
import { pageTablePresentation } from "../demoPresentation";
import {
  nestedInnerFeatures,
  nestedOuterFeatures,
} from "../nestedTablePlugins";

/** Mantine-native cell visuals (Avatar · Badge · Progress). */
const MANTINE_CELLS: DemoCells = {
  Avatar: ({ name }: AvatarCellProps) => (
    <Avatar name={name} color="blue.8" variant="filled" radius="xl" size={36} />
  ),
  Status: ({ status, label }: StatusCellProps) => (
    <Badge color={statusTone(status)} variant="light" radius="sm">
      {label}
    </Badge>
  ),
  Load: ({ value, meta, label }: LoadCellProps) => (
    <Stack gap={4} miw={90}>
      <Progress aria-label={label} value={value} size="sm" radius="xl" />
      <Text size="xs" c="var(--mantine-color-text)">
        {meta}
      </Text>
    </Stack>
  ),
};

/**
 * The orders under one person, as a nested table — the kit's own `<DataTable>`
 * inside a row, so the reader gets the same table twice over.
 */
const nestedOrders = (row: Person) => ({
  label: `${row.name} — recent orders`,
  table: (defaults: NestedTableDefaults) => (
    <DataTable<DemoOrder>
      {...defaults}
      data={demoOrders(row)}
      columns={DEMO_ORDER_COLUMNS}
      rowKey={(order) => order.id}
      features={[cards(), ...nestedInnerFeatures<DemoOrder>()]}
    />
  ),
});

export function MantineDemo({
  mode,
  locale,
  dark,
  pageMode,
  urlKey,
  density,
  filtersUi,
  animate,
  grouping,
  tree,
  nested,
  rowMode,
  batch,
  rowMutations,
  rowReorder,
  rowPinning,
  pinnedSummaryRows,
  summaryRow,
  cellSpan,
  extraRows,
  rowStyle,
  highlight,
  failure,
  dataState,
  onRowActivate,
  onRecover,
  customCard,
  realtime,
  editing,
  cellNavigation,
  columnSelectionCheckbox,
  forceMobile,
  maxHeight,
  exportCsv,
  headerFilters,
  filterFields,
  columnGroups,
  sparkline,
  formulaColumns,
  derivedFields,
  editorShowcase,
  columnMenu,
  filterControls,
  bulkActions,
  rowSelection,
  statusBar,
  contextMenu,
  densityChooser,
  onDensityChange,
  fullscreen,
  commandPalette,
  onPrint,
  printButton,
  undoRedoButtons,
  sidePanel,
  wide,
  defaultColumnLayout,
  focused,
}: Readonly<{
  mode: DataMode;
  locale: Locale;
  dark?: boolean;
  pageMode?: PageMode;
  urlKey?: string;
  density?: Density;
  filtersUi?: FiltersUi;
  animate?: boolean;
  grouping?: boolean;
  tree?: boolean;
  nested?: boolean;
  rowMode?: boolean;
  batch?: boolean;
  rowMutations?: boolean;
  rowReorder?: boolean;
  rowPinning?: boolean;
  pinnedSummaryRows?: boolean;
  summaryRow?: boolean;
  cellSpan?: boolean;
  extraRows?: boolean;
  rowStyle?: boolean;
  highlight?: boolean;
  failure?: Failure;
  /** Which data state the table shows. */
  dataState?: MobileDataState;
  /** The host callback when a row or card is activated. */
  onRowActivate?: (row: Person) => void;
  onRecover?: () => void;
  customCard?: boolean;
  /** Apply live row patches on a timer, the way a socket feed would. */
  realtime?: boolean;
  editing?: boolean;
  cellNavigation?: boolean;
  columnSelectionCheckbox?: boolean;
  headerFilters?: boolean;
  filterFields?: boolean;
  columnGroups?: boolean;
  sparkline?: boolean;
  /** Columns built from user-typed formulas, appended after the declared set. */
  formulaColumns?: readonly ColumnDef<Person>[];
  /** Write the id-derived fields onto the rows, so a formula can read them. */
  derivedFields?: boolean;
  /** Add the boolean and multi-select editor columns. */
  editorShowcase?: boolean;
  /** Show the Columns menu. Defaults to on unless the page is focused. */
  columnMenu?: boolean;
  /** Show the Filters control. Defaults to on unless the page is focused. */
  filterControls?: boolean;
  /** Bulk actions, which are what turn row selection on. Defaults to on
   *  unless the page is focused. */
  bulkActions?: boolean;
  /** Row selection with no bulk bar. */
  rowSelection?: boolean;
  statusBar?: boolean;
  contextMenu?: boolean;
  densityChooser?: boolean;
  onDensityChange?: (next: "comfortable" | "compact") => void;
  fullscreen?: boolean;
  commandPalette?: boolean;
  onPrint?: () => void;
  printButton?: boolean;
  undoRedoButtons?: boolean;
  sidePanel?: NonNullable<FeatureProps<Person>["sidePanel"]>;
  /** Use the wide, horizontally-scrolling column set with Person pinned. */
  wide?: boolean;
  /** The column layout the page starts from. */
  defaultColumnLayout?: Partial<ColumnLayoutState>;
  forceMobile?: boolean;
  maxHeight?: number;
  /** Dedicated pages hide unrelated filter/action/view chrome. */
  focused?: boolean;
  /**
   * Export configuration for the toolbar button. Defaults to a plain CSV of
   * the current page; the grouping demo overrides it to write the grouped
   * sheet as a spreadsheet.
   */
  exportCsv?: NonNullable<FeatureProps<Person>["exportCsv"]>;
}>) {
  const s = strings(locale);
  const filters = useDemoFilterDefs(locale);
  const rowActionsShown = showsRowActions({
    rowMutations,
    focused,
    columnGroups,
  });
  return (
    <MantineProvider forceColorScheme={dark ? "dark" : "light"}>
      <DirectionProvider
        initialDirection={getDirection(locale)}
        detectDirection={false}
      >
        <DemoBody
          rowActionsShown={rowActionsShown}
          mode={mode}
          pageMode={pageMode}
          urlKey={urlKey}
          defaultColumnLayout={
            // The wide showcase pins BOTH edges by default: person at the
            // start, the actions column at the end (it pins like any column).
            wide
              ? {
                  pinned: focused
                    ? { person: "start" }
                    : { person: "start", actions: "end" },
                }
              : (defaultColumnLayout ?? LIVE_DEFAULT_LAYOUT)
          }
          grouping={grouping}
          tree={tree}
          rowMode={rowMode}
          batch={batch}
          rowMutations={rowMutations}
          rowReorder={rowReorder}
          rowPinning={rowPinning}
          pinnedSummaryRows={pinnedSummaryRows}
          summaryRow={summaryRow}
          cellSpan={cellSpan}
          extraRows={extraRows}
          rowStyle={rowStyle}
          highlight={highlight}
          failure={failure}
          dataState={dataState}
          onRowActivate={onRowActivate}
          onRecover={onRecover}
          customCard={customCard}
          realtime={realtime}
          editing={editing}
          derivedFields={derivedFields}
          formulaColumns={formulaColumns}
          render={(
            source,
            { features: demoFeatures, demoRowHandlers, ...columns }
          ) => (
            <DataTable
              source={source}
              columns={
                wide
                  ? makeWideColumns(locale, MANTINE_CELLS, {
                      editable: Boolean(
                        editing === true ||
                        rowMode === true ||
                        batch === true ||
                        editorShowcase === true
                      ),
                    })
                  : makeColumns(locale, MANTINE_CELLS, {
                      groups: columnGroups,
                      sparkline,
                      editors: editorShowcase,
                      formulas: formulaColumns,
                      editable: Boolean(
                        editing === true ||
                        rowMode === true ||
                        batch === true ||
                        editorShowcase === true
                      ),
                    })
              }
              rowKey={(r) => r.id}
              features={[
                ...(nested ? nestedOuterFeatures<Person>() : []),
                ...kitChromeFeatures(KIT_CHROME, {
                  cellNavigation,
                  columnSelectionCheckbox,
                  densityChooser,
                  editing,
                  exportCsv,
                  focused,
                  fullscreen,
                  headerFilters,
                  nested: nested ? nestedOrders : undefined,
                  nestedOpenIds: nestedOpenIds(nested, source.rows),
                  onPrint,
                  printButton,
                  undoRedoButtons,
                  urlKey,
                  bulkActions,
                  rowSelection,
                  bulkActionList: makeBulkActions(locale, demoRowHandlers),
                  collapsibleColumnGroups: columns.collapsibleColumnGroups,
                  columnMenu,
                  rowActions: rowActionsShown
                    ? makeActions(locale, demoRowHandlers)
                    : undefined,
                  commandPalette,
                  contextMenu,
                  filterControls,
                  filterDefs: filters,
                  filtersMode: filtersUi,
                  filterFields,
                  filterTypeSpecs: demoFilterTypes(),
                  sidePanel,
                  statusBar,
                  kitFeatures: columns.kitFeatures,
                }),
                ...(demoFeatures ?? []),
              ]}
              onDensityChange={onDensityChange}
              {...columns}
              density={density}
              {...pageTablePresentation(locale, s.search)}
              rowActionsLayout={rowMutations ? "menu" : undefined}
              confirm={demoConfirm}
              animate={animate}
              stickyHeader
              stickyTop={8}
              forceMobile={forceMobile}
              maxHeight={maxHeight}
            />
          )}
        />
      </DirectionProvider>
    </MantineProvider>
  );
}
